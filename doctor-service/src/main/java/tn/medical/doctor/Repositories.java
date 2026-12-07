package tn.medical.doctor;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

public final class Repositories {
    private Repositories() {}

    public interface SpecialtyRepository extends JpaRepository<Specialty, Long> {
        boolean existsByNameIgnoreCase(String name);
    }

    public interface DoctorRepository extends JpaRepository<Doctor, Long> {
        Optional<Doctor> findByUserId(Long userId);

        // specialtyId = 0 means "any" (avoids untyped NULL parameters on PostgreSQL)
        @Query("""
                select d from Doctor d left join d.specialty s
                where (lower(d.name) like lower(concat('%', :q, '%')) or lower(coalesce(s.name,'')) like lower(concat('%', :q, '%')))
                  and (:specialtyId = 0 or s.id = :specialtyId)
                  and lower(coalesce(d.city,'')) like lower(concat('%', :city, '%'))
                """)
        Page<Doctor> search(@Param("q") String q, @Param("specialtyId") long specialtyId,
                            @Param("city") String city, Pageable pageable);
    }

    /**
     * All state transitions are single conditional UPDATE statements: the database decides
     * who wins a race, never a read-then-write in Java. now() is the DB clock.
     */
    public interface SlotRepository extends JpaRepository<Slot, Long> {

        List<Slot> findByDoctorIdAndStartTimeBetweenOrderByStartTime(Long doctorId, Instant from, Instant to);

        boolean existsByDoctorIdAndStartTime(Long doctorId, Instant start);

        @Modifying(clearAutomatically = true, flushAutomatically = true)
        @Query(value = """
                UPDATE slots SET status='RESERVED', reservation_id=:rid, reserved_by=:patient,
                       reserved_until = now() + (:ttl * interval '1 second')
                WHERE id=:id AND start_time > now()
                  AND (status='AVAILABLE' OR (status='RESERVED' AND reserved_until < now()))
                """, nativeQuery = true)
        int tryReserve(@Param("id") Long id, @Param("rid") String rid,
                       @Param("patient") Long patient, @Param("ttl") int ttl);

        @Modifying(clearAutomatically = true, flushAutomatically = true)
        @Query(value = """
                UPDATE slots SET status='BOOKED', appointment_id=:aid, reserved_until=NULL
                WHERE id=:id AND status='RESERVED' AND reservation_id=:rid AND reserved_until > now()
                """, nativeQuery = true)
        int tryConfirm(@Param("id") Long id, @Param("rid") String rid, @Param("aid") Long aid);

        @Modifying(clearAutomatically = true, flushAutomatically = true)
        @Query(value = """
                UPDATE slots SET status='AVAILABLE', reservation_id=NULL, reserved_by=NULL, reserved_until=NULL
                WHERE id=:id AND status='RESERVED' AND reservation_id=:rid
                """, nativeQuery = true)
        int release(@Param("id") Long id, @Param("rid") String rid);

        @Modifying(clearAutomatically = true, flushAutomatically = true)
        @Query(value = """
                UPDATE slots SET status='AVAILABLE', reservation_id=NULL, reserved_by=NULL,
                       reserved_until=NULL, appointment_id=NULL
                WHERE id=:id AND status='BOOKED' AND appointment_id=:aid
                """, nativeQuery = true)
        int unbook(@Param("id") Long id, @Param("aid") Long aid);

        @Modifying(clearAutomatically = true, flushAutomatically = true)
        @Query(value = "DELETE FROM slots WHERE id=:id AND doctor_id=:doctorId AND status='AVAILABLE'", nativeQuery = true)
        int deleteAvailable(@Param("id") Long id, @Param("doctorId") Long doctorId);

        /** Housekeeping only: correctness never depends on this job (expiry is evaluated lazily in SQL). */
        @Modifying(clearAutomatically = true, flushAutomatically = true)
        @Query(value = """
                UPDATE slots SET status='AVAILABLE', reservation_id=NULL, reserved_by=NULL, reserved_until=NULL
                WHERE status='RESERVED' AND reserved_until < now()
                """, nativeQuery = true)
        int cleanupExpired();
    }
}
