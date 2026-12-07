package tn.medical.appointment;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public final class Repositories {
    private Repositories() {}

    public interface AppointmentRepository extends JpaRepository<Appointment, Long> {
        List<Appointment> findByPatientIdAndStatusNotInOrderByStartTimeDesc(Long patientId, Collection<AppointmentStatus> hidden);
        List<Appointment> findByDoctorUserIdAndStatusNotInOrderByStartTimeDesc(Long doctorUserId, Collection<AppointmentStatus> hidden);
        Optional<Appointment> findByPatientIdAndIdempotencyKey(Long patientId, String key);
        boolean existsByPatientIdAndStartTimeAndStatusIn(Long patientId, Instant start, Collection<AppointmentStatus> st);
        boolean existsByPatientIdAndStartTimeAndStatusInAndIdNot(Long patientId, Instant start, Collection<AppointmentStatus> st, Long id);
        Page<Appointment> findByStatusNotInOrderByStartTimeDesc(Collection<AppointmentStatus> hidden, Pageable p);
        Page<Appointment> findByStatusOrderByStartTimeDesc(AppointmentStatus status, Pageable p);
        List<Appointment> findByStatusAndCreatedAtBefore(AppointmentStatus status, Instant before);
        List<Appointment> findByStatusAndEndTimeBefore(AppointmentStatus status, Instant before);
    }

    public interface OutboxRepository extends JpaRepository<OutboxEvent, Long> {
        List<OutboxEvent> findTop50ByPublishedAtIsNullOrderByIdAsc();
    }
}
