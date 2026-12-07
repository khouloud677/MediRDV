package tn.medical.doctor;

import jakarta.validation.constraints.*;

import java.time.Instant;

public final class Dtos {
    private Dtos() {}

    public record DoctorDto(Long id, Long userId, String name, Long specialtyId, String specialtyName,
                            String address, String city, String phone, String bio, Integer feeTnd) {
        public static DoctorDto of(Doctor d) {
            Specialty s = d.getSpecialty();
            return new DoctorDto(d.getId(), d.getUserId(), d.getName(), s == null ? null : s.getId(),
                    s == null ? null : s.getName(), d.getAddress(), d.getCity(), d.getPhone(), d.getBio(), d.getFeeTnd());
        }
    }

    /** status is the *effective* status: an expired RESERVED slot is reported as AVAILABLE. */
    public record SlotDto(Long id, Long doctorId, Instant startTime, Instant endTime, SlotStatus status) {
        public static SlotDto of(Slot s) {
            SlotStatus st = s.getStatus();
            if (st == SlotStatus.RESERVED && s.getReservedUntil() != null && s.getReservedUntil().isBefore(Instant.now()))
                st = SlotStatus.AVAILABLE;
            return new SlotDto(s.getId(), s.getDoctorId(), s.getStartTime(), s.getEndTime(), st);
        }
    }

    public record ReservationResponse(String reservationId, Instant expiresAt, SlotDto slot, DoctorDto doctor) {}

    public record ReserveRequest(@NotNull Long patientId) {}
    public record ConfirmRequest(@NotNull Long appointmentId) {}

    public record BulkSlotsRequest(@NotNull Instant start, @NotNull Instant end,
                                   @Min(10) @Max(240) int durationMinutes) {}

    public record UpdateDoctorRequest(@NotBlank String name, Long specialtyId, String address, String city,
                                      String phone, @Size(max = 1000) String bio, @PositiveOrZero Integer feeTnd) {}

    public record SpecialtyRequest(@NotBlank String name) {}
}
