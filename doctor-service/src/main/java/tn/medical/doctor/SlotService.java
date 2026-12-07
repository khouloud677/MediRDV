package tn.medical.doctor;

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
        return slots.saveAll(toSave).stream().map(SlotDto::of).toList();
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
        if (slots.tryReserve(slotId, rid, patientId, ttl) == 0)
            throw new ApiException(HttpStatus.CONFLICT, "Ce créneau n'est plus disponible");
        Slot s = slots.findById(slotId).orElseThrow();
        Doctor d = doctors.findById(s.getDoctorId()).orElseThrow();
        return new ReservationResponse(rid, s.getReservedUntil(), SlotDto.of(s), DoctorDto.of(d));
    }

    @Transactional
    public void confirm(Long slotId, String rid, Long appointmentId) {
        if (slots.tryConfirm(slotId, rid, appointmentId) == 1) return;
        Slot s = slots.findById(slotId).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Créneau introuvable"));
        if (s.getStatus() == SlotStatus.BOOKED && appointmentId.equals(s.getAppointmentId())) return; // idempotent retry
        boolean holdLost = s.getStatus() == SlotStatus.AVAILABLE
                || (s.getStatus() == SlotStatus.RESERVED && rid.equals(s.getReservationId()));
        if (holdLost) throw new ApiException(HttpStatus.GONE, "La réservation a expiré");
        throw new ApiException(HttpStatus.CONFLICT, "Ce créneau n'est plus disponible");
    }

    @Transactional
    public void release(Long slotId, String rid) { slots.release(slotId, rid); }

    @Transactional
    public void unbook(Long slotId, Long appointmentId) { slots.unbook(slotId, appointmentId); }

    @Scheduled(fixedDelay = 30_000)
    @Transactional
    public void cleanup() { slots.cleanupExpired(); }
}
