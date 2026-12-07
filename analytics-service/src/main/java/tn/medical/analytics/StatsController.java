package tn.medical.analytics;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/analytics")
public class StatsController {

    public record Point(String label, long value) {}
    public record Stats(long created, long cancelled, long rescheduled, List<Point> createdPerDay,
                        List<Point> bySpecialty, List<Point> topDoctors) {}

    private final EventLogRepository repo;
    public StatsController(EventLogRepository repo) { this.repo = repo; }

    @GetMapping("/stats")
    public Stats stats(HttpServletRequest req) {
        if (!"ADMIN".equals(req.getHeader("X-User-Role"))) throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        return new Stats(repo.countByType("APPOINTMENT_CREATED"), repo.countByType("APPOINTMENT_CANCELLED"),
                repo.countByType("APPOINTMENT_RESCHEDULED"),
                points(repo.createdPerDay()), points(repo.createdPerSpecialty()), points(repo.topDoctors()));
    }

    private List<Point> points(List<Object[]> rows) {
        return rows.stream().map(r -> new Point(String.valueOf(r[0]), ((Number) r[1]).longValue())).toList();
    }
}
