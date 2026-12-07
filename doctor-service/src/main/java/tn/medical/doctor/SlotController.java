package tn.medical.doctor;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import tn.medical.doctor.Dtos.*;
import tn.medical.doctor.Repositories.DoctorRepository;

import java.util.List;

@RestController
@RequestMapping("/slots")
public class SlotController {

    private final SlotService service;
    private final DoctorRepository doctors;

    public SlotController(SlotService service, DoctorRepository doctors) {
        this.service = service; this.doctors = doctors;
    }

    // ---- public to authenticated users / doctor management (through the gateway)

    @PostMapping("/bulk")
    @ResponseStatus(HttpStatus.CREATED)
    public List<SlotDto> bulk(HttpServletRequest req, @Valid @RequestBody BulkSlotsRequest body) {
        CurrentUser u = CurrentUser.from(req).require("DOCTOR");
        Doctor d = doctors.findByUserId(u.id()).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Profil médecin introuvable"));
        return service.createBulk(d, body);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(HttpServletRequest req, @PathVariable Long id) {
        CurrentUser u = CurrentUser.from(req).require("DOCTOR");
        Doctor d = doctors.findByUserId(u.id()).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Profil médecin introuvable"));
        service.deleteAvailable(id, d.getId());
    }

    // ---- INTERNAL reservation protocol (called by appointment-service via Eureka; blocked at the gateway)

    @PostMapping("/{id}/reservations")
    @ResponseStatus(HttpStatus.CREATED)
    public ReservationResponse reserve(@PathVariable Long id, @Valid @RequestBody ReserveRequest body) {
        return service.reserve(id, body.patientId());
    }

    @PostMapping("/{id}/reservations/{rid}/confirm")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void confirm(@PathVariable Long id, @PathVariable String rid, @Valid @RequestBody ConfirmRequest body) {
        service.confirm(id, rid, body.appointmentId());
    }

    @DeleteMapping("/{id}/reservations/{rid}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void release(@PathVariable Long id, @PathVariable String rid) {
        service.release(id, rid);
    }

    @DeleteMapping("/{id}/booking")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void unbook(@PathVariable Long id, @RequestParam Long appointmentId) {
        service.unbook(id, appointmentId);
    }
}
