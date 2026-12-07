package tn.medical.doctor;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.medical.doctor.Dtos.*;
import tn.medical.doctor.Repositories.*;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Service
public class SlotService {
    private static final Logger log = LoggerFactory.getLogger(SlotService.class);

    private final SlotRepository slots;
    private final DoctorRepository doctors;
    private final int ttl;

    public SlotService(SlotRepository slots, DoctorRepository doctors,
                       @Value("${slots.reservation-ttl-seconds}") int ttl) {
        this.slots = slots; this.doctors = doctors; this.ttl = ttl;
    }

    public List<SlotDto> list(Long doctorId, Instant from, Instant to) {
        return slots.findByDoctorIdAndStartTimeBetweenOrderByStartTime(doctorId, from, to)
                .stream().map(SlotDto::of).toList();
    }

    @Transactional
    public List<SlotDto> createBulk(Doctor doctor, BulkSlotsRequest r) {
        if (!r.start().isBefore(r.end())) throw new ApiException(HttpStatus.BAD_REQUEST, "La fin doit suivre le début");
        if (r.start().isBefore(Instant.now())) throw new ApiException(HttpStatus.BAD_REQUEST, "Impossible de créer un créneau dans le passé");
        Duration step = Duration.ofMinutes(r.durationMinutes());
        List<Slot> toSave = new ArrayList<>();
        for (Instant t = r.start(); !t.plus(step).isAfter(r.end()); t = t.plus(step)) {
            if (toSave.size() >= 200) throw new ApiException(HttpStatus.BAD_REQUEST, "Maximum 200 créneaux par opération");
            if (!slots.existsByDoctorIdAndStartTime(doctor.getId(), t))
                toSave.add(Slot.builder().doctorId(doctor.getId()).startTime(t).endTime(t.plus(step)).build());
        }
        List<Slot> saved = slots.saveAll(toSave);
        log.info("[FLOW][DOCTOR] SLOTS_CREATED doctorId={} count={}", doctor.getId(), saved.size());
        return saved.stream().map(SlotDto::of).toList();
    }

    @Transactional
    public void deleteAvailable(Long slotId, Long doctorId) {
        if (slots.deleteAvailable(slotId, doctorId) == 0) {
            Slot s = slots.findById(slotId).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Créneau introuvable"));
            if (!s.getDoctorId().equals(doctorId)) throw new ApiException(HttpStatus.FORBIDDEN, "Accès refusé");
            throw new ApiException(HttpStatus.CONFLICT, "Seuls les créneaux libres peuvent être supprimés");
        }
    }

    // ---------------------------------------------------------------- reservation protocol

    @Transactional
    public ReservationResponse reserve(Long slotId, Long patientId) {
        slots.findById(slotId).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Créneau introuvable"));
        String rid = UUID.randomUUID().toString();
        if (slots.tryReserve(slotId, rid, patientId, ttl) == 0) {
            log.warn("[FLOW][DOCTOR] RESERVATION_REJECTED slotId={} reason=not-available", slotId);
            throw new ApiException(HttpStatus.CONFLICT, "Ce créneau n'est plus disponible");
        }
        Slot s = slots.findById(slotId).orElseThrow();
        Doctor d = doctors.findById(s.getDoctorId()).orElseThrow();
        log.info("[FLOW][DOCTOR] SLOT_RESERVED slotId={} doctorId={} expiresAt={}",
                slotId, d.getId(), s.getReservedUntil());
        return new ReservationResponse(rid, s.getReservedUntil(), SlotDto.of(s), DoctorDto.of(d));
    }

    @Transactional
    public void confirm(Long slotId, String rid, Long appointmentId) {
        if (slots.tryConfirm(slotId, rid, appointmentId) == 1) {
            log.info("[FLOW][DOCTOR] SLOT_BOOKED slotId={} appointmentId={}", slotId, appointmentId);
            return;
        }
        Slot s = slots.findById(slotId).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Créneau introuvable"));
        if (s.getStatus() == SlotStatus.BOOKED && appointmentId.equals(s.getAppointmentId())) {
            log.info("[FLOW][DOCTOR] SLOT_ALREADY_BOOKED slotId={} appointmentId={}", slotId, appointmentId);
            return; // idempotent retry
        }
        boolean holdLost = s.getStatus() == SlotStatus.AVAILABLE
                || (s.getStatus() == SlotStatus.RESERVED && rid.equals(s.getReservationId()));
        if (holdLost) throw new ApiException(HttpStatus.GONE, "La réservation a expiré");
        throw new ApiException(HttpStatus.CONFLICT, "Ce créneau n'est plus disponible");
    }

    @Transactional
    public void release(Long slotId, String rid) {
        int released = slots.release(slotId, rid);
        log.info("[FLOW][DOCTOR] RESERVATION_RELEASE slotId={} changed={}", slotId, released);
    }

    @Transactional
    public void unbook(Long slotId, Long appointmentId) {
        int released = slots.unbook(slotId, appointmentId);
        log.info("[FLOW][DOCTOR] SLOT_UNBOOKED slotId={} appointmentId={} changed={}",
                slotId, appointmentId, released);
    }

    @Scheduled(fixedDelay = 30_000)
    @Transactional
    public void cleanup() { slots.cleanupExpired(); }
}
