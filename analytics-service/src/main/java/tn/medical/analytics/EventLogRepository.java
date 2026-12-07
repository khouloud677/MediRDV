package tn.medical.analytics;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface EventLogRepository extends JpaRepository<EventLog, Long> {

    long countByType(String type);

    @Query(value = """
            SELECT to_char(occurred_at AT TIME ZONE 'Africa/Tunis', 'YYYY-MM-DD') AS d, count(*)
            FROM event_log WHERE type = 'APPOINTMENT_CREATED' AND occurred_at > now() - interval '14 days'
            GROUP BY d ORDER BY d
            """, nativeQuery = true)
    List<Object[]> createdPerDay();

    @Query(value = """
            SELECT coalesce(specialty, 'Non précisée') AS s, count(*) FROM event_log
            WHERE type = 'APPOINTMENT_CREATED' GROUP BY s ORDER BY count(*) DESC
            """, nativeQuery = true)
    List<Object[]> createdPerSpecialty();

    @Query(value = """
            SELECT doctor_name, count(*) FROM event_log
            WHERE type = 'APPOINTMENT_CREATED' GROUP BY doctor_name ORDER BY count(*) DESC LIMIT 5
            """, nativeQuery = true)
    List<Object[]> topDoctors();
}
