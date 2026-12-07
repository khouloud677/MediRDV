package tn.medical.appointment;

import jakarta.annotation.PostConstruct;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import tn.medical.appointment.Repositories.AppointmentRepository;

import java.time.Duration;
import java.time.Instant;

@Component
public class Housekeeping {
    private final AppointmentRepository repo;
    private final JdbcTemplate jdbc;

    public Housekeeping(AppointmentRepository repo, JdbcTemplate jdbc) { this.repo = repo; this.jdbc = jdbc; }

    /** Last line of defence against double booking: one active appointment per slot. */
    @PostConstruct
    void createGuardIndex() {
        try {
            jdbc.execute("CREATE UNIQUE INDEX IF NOT EXISTS uq_active_appointment_slot ON appointments (slot_id) "
                    + "WHERE status IN ('PENDING','CONFIRMED')");
        } catch (Exception ignored) { /* table not created yet on very first boot: recreated next start */ }
    }

    @Scheduled(fixedDelay = 60_000)
    @Transactional
    public void sweep() {
        // crash between "save PENDING" and "confirm": the slot hold already expired by itself
        repo.findByStatusAndCreatedAtBefore(AppointmentStatus.PENDING, Instant.now().minus(Duration.ofMinutes(2)))
                .forEach(a -> a.setStatus(AppointmentStatus.FAILED));
        repo.findByStatusAndEndTimeBefore(AppointmentStatus.CONFIRMED, Instant.now())
                .forEach(a -> a.setStatus(AppointmentStatus.COMPLETED));
    }
}
