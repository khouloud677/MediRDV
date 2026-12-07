package tn.medical.appointment;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.client.RestClientException;
import tn.medical.appointment.DoctorClient.DoctorCallException;
import tn.medical.appointment.DoctorClient.Reservation;
import tn.medical.appointment.Repositories.*;

import java.time.Duration;
import java.time.Instant;
import java.util.List;

import static tn.medical.appointment.AppointmentStatus.*;

/**
 * Booking saga. doctor-service decides whether a slot can be held; this service never assumes availability.
 *   1. reserve (temporary hold, TTL)   2. save PENDING   3. confirm hold -> BOOKED
 *   4. CONFIRMED + outbox row (one local transaction)    5. outbox relay publishes the event
 */
@Service
public class BookingService {
    private static final Logger log = LoggerFactory.getLogger(BookingService.class);
    private static final List<AppointmentStatus> ACTIVE = List.of(PENDING, CONFIRMED);

    private final AppointmentRepository repo;
    private final OutboxRepository outbox;
    private final DoctorClient doctor;
    private final TransactionTemplate tx;
    private final ObjectMapper mapper;
    private final long minCancelHours;

    public BookingService(AppointmentRepository repo, OutboxRepository outbox, DoctorClient doctor,
                          TransactionTemplate tx, ObjectMapper mapper,
                          @Value("${app.rules.min-cancel-hours}") long minCancelHours) {
        this.repo = repo; this.outbox = outbox; this.doctor = doctor; this.tx = tx;
        this.mapper = mapper; this.minCancelHours = minCancelHours;
    }

    // ------------------------------------------------------------------ book

    public Appointment book(CurrentUser user, Long slotId, String idempotencyKey) {
        log.info("[FLOW][BOOKING] START patientId={} slotId={}", user.id(), slotId);
        if (idempotencyKey != null) {
            var existing = repo.findByPatientIdAndIdempotencyKey(user.id(), idempotencyKey);
            if (existing.isPresent()) {
                if (existing.get().getStatus() == FAILED)
                    throw new ApiException(HttpStatus.CONFLICT, "La tentative précédente a échoué, veuillez réessayer");
                log.info("[FLOW][BOOKING] IDEMPOTENT_REPLAY appointmentId={} keyPresent=true",
                        existing.get().getId());
                return existing.get();   // retry of an already-processed request: same answer, no second booking
            }
        }

        Reservation r = reserve(slotId, user.id());

        if (repo.existsByPatientIdAndStartTimeAndStatusIn(user.id(), r.slot().startTime(), ACTIVE)) {
            safeRelease(slotId, r.reservationId());
            throw new ApiException(HttpStatus.CONFLICT, "Vous avez déjà un rendez-vous à cette heure");
        }

        Appointment pending = tx.execute(s -> repo.save(Appointment.builder()
                .patientId(user.id()).patientName(user.name()).patientEmail(user.email())
                .doctorId(r.doctor().id()).doctorUserId(r.doctor().userId()).doctorName(r.doctor().name())
                .specialty(r.doctor().specialtyName()).address(r.doctor().address()).city(r.doctor().city())
                .slotId(slotId).reservationId(r.reservationId())
                .startTime(r.slot().startTime()).endTime(r.slot().endTime())
                .status(PENDING).idempotencyKey(idempotencyKey).build()));
        log.info("[FLOW][BOOKING] PENDING_SAVED appointmentId={} slotId={}", pending.getId(), slotId);

        try {
            log.info("[FLOW][BOOKING] REQUEST doctor-service action=confirm appointmentId={} slotId={}",
                    pending.getId(), slotId);
            doctor.confirm(slotId, r.reservationId(), pending.getId());
            log.info("[FLOW][BOOKING] RESPONSE doctor-service action=confirm result=BOOKED appointmentId={} slotId={}",
                    pending.getId(), slotId);
        } catch (DoctorCallException e) {
            log.warn("[FLOW][BOOKING] CONFIRM_FAILED appointmentId={} slotId={} doctorStatus={}",
                    pending.getId(), slotId, e.status());
            markFailed(pending);
            if (e.status() != 410) safeRelease(slotId, r.reservationId());
            throw new ApiException(HttpStatus.CONFLICT, e.status() == 410
                    ? "La réservation a expiré, veuillez réessayer" : "Ce créneau n'est plus disponible");
        } catch (RestClientException e) {
            log.error("[FLOW][BOOKING] DOCTOR_SERVICE_UNAVAILABLE action=confirm appointmentId={} slotId={}",
                    pending.getId(), slotId);
            markFailed(pending);
            safeRelease(slotId, r.reservationId());   // if this fails too, the hold expires on its own
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "Service des médecins indisponible");
        }

        Appointment confirmed = tx.execute(s -> {
            pending.setStatus(CONFIRMED);
            Appointment saved = repo.save(pending);
            addOutbox(AppointmentEvent.CREATED, saved, "PATIENT");
            return saved;
        });
        log.info("[FLOW][BOOKING] CONFIRMED appointmentId={} slotId={} event={}",
                confirmed.getId(), slotId, AppointmentEvent.CREATED);
        return confirmed;
    }

    // ------------------------------------------------------------------ cancel

    public Appointment cancel(CurrentUser user, Long id) {
        Appointment a = find(id);
        log.info("[FLOW][BOOKING] CANCEL_START appointmentId={} slotId={} actorRole={}",
                id, a.getSlotId(), user.role());
        authorize(user, a);
        if (a.getStatus() != CONFIRMED) throw new ApiException(HttpStatus.CONFLICT, "Ce rendez-vous ne peut plus être annulé");
        if ("PATIENT".equals(user.role())) enforceNotice(a);

        try { doctor.unbook(a.getSlotId(), a.getId()); }   // idempotent on the doctor side
        catch (RestClientException e) { throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "Service des médecins indisponible"); }

        Appointment cancelled = tx.execute(s -> {
            a.setStatus(CANCELLED);
            Appointment saved = repo.save(a);
            addOutbox(AppointmentEvent.CANCELLED, saved, user.role());
            return saved;
        });
        log.info("[FLOW][BOOKING] CANCELLED appointmentId={} slotId={} event={}",
                cancelled.getId(), cancelled.getSlotId(), AppointmentEvent.CANCELLED);
        return cancelled;
    }

    // ------------------------------------------------------------------ reschedule

    /** New slot is secured first; the old one is only released after the appointment points to the new one. */
    public Appointment reschedule(CurrentUser user, Long id, Long newSlotId) {
        Appointment a = find(id);
        log.info("[FLOW][BOOKING] RESCHEDULE_START appointmentId={} oldSlotId={} newSlotId={}",
                id, a.getSlotId(), newSlotId);
        if (!a.getPatientId().equals(user.id())) throw new ApiException(HttpStatus.FORBIDDEN, "Accès refusé");
        if (a.getStatus() != CONFIRMED) throw new ApiException(HttpStatus.CONFLICT, "Ce rendez-vous ne peut plus être déplacé");
        if (a.getSlotId().equals(newSlotId)) throw new ApiException(HttpStatus.CONFLICT, "Choisissez un autre créneau");
        enforceNotice(a);

        Reservation r = reserve(newSlotId, user.id());
        if (repo.existsByPatientIdAndStartTimeAndStatusInAndIdNot(user.id(), r.slot().startTime(), ACTIVE, a.getId())) {
            safeRelease(newSlotId, r.reservationId());
            throw new ApiException(HttpStatus.CONFLICT, "Vous avez déjà un rendez-vous à cette heure");
        }
        try {
            doctor.confirm(newSlotId, r.reservationId(), a.getId());
        } catch (DoctorCallException e) {
            if (e.status() != 410) safeRelease(newSlotId, r.reservationId());
            throw new ApiException(HttpStatus.CONFLICT, "Ce créneau n'est plus disponible");
        } catch (RestClientException e) {
            safeRelease(newSlotId, r.reservationId());
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "Service des médecins indisponible");
        }

        Long oldSlot = a.getSlotId();
        Appointment saved = tx.execute(s -> {
            a.setSlotId(newSlotId); a.setReservationId(r.reservationId());
            a.setStartTime(r.slot().startTime()); a.setEndTime(r.slot().endTime());
            a.setDoctorId(r.doctor().id()); a.setDoctorUserId(r.doctor().userId()); a.setDoctorName(r.doctor().name());
            a.setSpecialty(r.doctor().specialtyName()); a.setAddress(r.doctor().address()); a.setCity(r.doctor().city());
            Appointment x = repo.save(a);
            addOutbox(AppointmentEvent.RESCHEDULED, x, "PATIENT");
            return x;
        });
        try { doctor.unbook(oldSlot, saved.getId()); }
        catch (RuntimeException e) { log.warn("Could not free old slot {} (will stay BOOKED until fixed manually)", oldSlot, e); }
        log.info("[FLOW][BOOKING] RESCHEDULED appointmentId={} oldSlotId={} newSlotId={} event={}",
                saved.getId(), oldSlot, newSlotId, AppointmentEvent.RESCHEDULED);
        return saved;
    }

    // ------------------------------------------------------------------ helpers

    private Reservation reserve(Long slotId, Long patientId) {
        try {
            log.info("[FLOW][BOOKING] REQUEST doctor-service action=reserve slotId={}", slotId);
            Reservation reservation = doctor.reserve(slotId, patientId);
            log.info("[FLOW][BOOKING] RESPONSE doctor-service action=reserve result=RESERVED slotId={} doctorId={} expiresAt={}",
                    slotId, reservation.doctor().id(), reservation.expiresAt());
            return reservation;
        } catch (DoctorCallException e) {
            log.warn("[FLOW][BOOKING] RESERVE_REJECTED slotId={} doctorStatus={}", slotId, e.status());
            throw switch (e.status()) {
                case 409 -> new ApiException(HttpStatus.CONFLICT, "Ce créneau vient d'être réservé");
                case 404 -> new ApiException(HttpStatus.NOT_FOUND, "Créneau introuvable");
                default -> new ApiException(HttpStatus.BAD_GATEWAY, "Erreur du service des médecins");
            };
        } catch (RestClientException e) {
            log.error("[FLOW][BOOKING] DOCTOR_SERVICE_UNAVAILABLE action=reserve slotId={}", slotId);
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "Service des médecins indisponible");
        }
    }

    private void enforceNotice(Appointment a) {
        if (Duration.between(Instant.now(), a.getStartTime()).toHours() < minCancelHours)
            throw new ApiException(HttpStatus.CONFLICT,
                    "Modification impossible moins de " + minCancelHours + "h avant le rendez-vous");
    }

    private void authorize(CurrentUser u, Appointment a) {
        boolean ok = "ADMIN".equals(u.role())
                || ("PATIENT".equals(u.role()) && a.getPatientId().equals(u.id()))
                || ("DOCTOR".equals(u.role()) && u.id().equals(a.getDoctorUserId()));
        if (!ok) throw new ApiException(HttpStatus.FORBIDDEN, "Accès refusé");
    }

    public Appointment find(Long id) {
        return repo.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Rendez-vous introuvable"));
    }

    public Appointment findAuthorized(CurrentUser u, Long id) {
        Appointment a = find(id);
        authorize(u, a);
        return a;
    }

    private void markFailed(Appointment a) {
        tx.executeWithoutResult(s -> { a.setStatus(FAILED); repo.save(a); });
    }

    private void safeRelease(Long slotId, String rid) {
        try { doctor.release(slotId, rid); }
        catch (RuntimeException e) { log.warn("Release of slot {} failed; the hold will expire by itself", slotId); }
    }

    private void addOutbox(String type, Appointment a, String actorRole) {
        try {
            outbox.save(OutboxEvent.builder().type(type).aggregateId(String.valueOf(a.getId()))
                    .payload(mapper.writeValueAsString(AppointmentEvent.of(type, a, actorRole))).build());
            log.info("[FLOW][OUTBOX] QUEUED event={} appointmentId={}", type, a.getId());
        } catch (JsonProcessingException e) {
            throw new IllegalStateException(e);
        }
    }
}
