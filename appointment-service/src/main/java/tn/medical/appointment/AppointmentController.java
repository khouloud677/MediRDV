package tn.medical.appointment;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import tn.medical.appointment.Repositories.AppointmentRepository;

import java.time.Instant;
import java.util.List;

@RestController
@RequestMapping("/appointments")
public class AppointmentController {

    public record BookRequest(@NotNull Long slotId) {}
    public record RescheduleRequest(@NotNull Long newSlotId) {}
    public record PageResponse<T>(List<T> content, long totalElements, int page, int size) {}

    public record AppointmentDto(Long id, Long patientId, String patientName, String patientEmail,
                                 Long doctorId, Long doctorUserId, String doctorName, String specialty,
                                 String address, String city, Long slotId, Instant startTime, Instant endTime,
                                 AppointmentStatus status, Instant createdAt) {
        static AppointmentDto of(Appointment a) {
            return new AppointmentDto(a.getId(), a.getPatientId(), a.getPatientName(), a.getPatientEmail(),
                    a.getDoctorId(), a.getDoctorUserId(), a.getDoctorName(), a.getSpecialty(), a.getAddress(),
                    a.getCity(), a.getSlotId(), a.getStartTime(), a.getEndTime(), a.getStatus(), a.getCreatedAt());
        }
    }

    private static final List<AppointmentStatus> HIDDEN = List.of(AppointmentStatus.PENDING, AppointmentStatus.FAILED);

    private final BookingService booking;
    private final AppointmentRepository repo;

    public AppointmentController(BookingService booking, AppointmentRepository repo) {
        this.booking = booking; this.repo = repo;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public AppointmentDto book(HttpServletRequest req, @RequestHeader(value = "Idempotency-Key", required = false) String key,
                               @Valid @RequestBody BookRequest body) {
        CurrentUser u = CurrentUser.from(req).require("PATIENT");
        return AppointmentDto.of(booking.book(u, body.slotId(), key));
    }

    @GetMapping("/mine")
    public List<AppointmentDto> mine(HttpServletRequest req) {
        CurrentUser u = CurrentUser.from(req).require("PATIENT", "DOCTOR");
        var list = "PATIENT".equals(u.role())
                ? repo.findByPatientIdAndStatusNotInOrderByStartTimeDesc(u.id(), HIDDEN)
                : repo.findByDoctorUserIdAndStatusNotInOrderByStartTimeDesc(u.id(), HIDDEN);
        return list.stream().map(AppointmentDto::of).toList();
    }

    @GetMapping("/admin")
    public PageResponse<AppointmentDto> admin(HttpServletRequest req,
                                              @RequestParam(required = false) AppointmentStatus status,
                                              @RequestParam(defaultValue = "0") int page,
                                              @RequestParam(defaultValue = "20") int size) {
        CurrentUser.from(req).require("ADMIN");
        var p = PageRequest.of(page, Math.min(size, 100));
        var res = status == null ? repo.findByStatusNotInOrderByStartTimeDesc(HIDDEN, p)
                                 : repo.findByStatusOrderByStartTimeDesc(status, p);
        return new PageResponse<>(res.map(AppointmentDto::of).getContent(), res.getTotalElements(), page, p.getPageSize());
    }

    @GetMapping("/{id}")
    public AppointmentDto get(HttpServletRequest req, @PathVariable Long id) {
        return AppointmentDto.of(booking.findAuthorized(CurrentUser.from(req), id));
    }

    @PostMapping("/{id}/cancel")
    public AppointmentDto cancel(HttpServletRequest req, @PathVariable Long id) {
        return AppointmentDto.of(booking.cancel(CurrentUser.from(req), id));
    }

    @PostMapping("/{id}/reschedule")
    public AppointmentDto reschedule(HttpServletRequest req, @PathVariable Long id,
                                     @Valid @RequestBody RescheduleRequest body) {
        CurrentUser u = CurrentUser.from(req).require("PATIENT");
        return AppointmentDto.of(booking.reschedule(u, id, body.newSlotId()));
    }
}
