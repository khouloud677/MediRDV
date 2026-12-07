package tn.medical.doctor;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import tn.medical.doctor.Dtos.*;
import tn.medical.doctor.Repositories.*;

import java.time.Instant;
import java.util.List;

@RestController
@RequestMapping("/doctors")
public class DoctorController {

    private final DoctorRepository doctors;
    private final SpecialtyRepository specialties;
    private final SlotService slotService;

    public DoctorController(DoctorRepository doctors, SpecialtyRepository specialties, SlotService slotService) {
        this.doctors = doctors; this.specialties = specialties; this.slotService = slotService;
    }

    @GetMapping
    public Page<DoctorDto> search(@RequestParam(defaultValue = "") String q,
                                  @RequestParam(defaultValue = "0") long specialtyId,
                                  @RequestParam(defaultValue = "") String city,
                                  @RequestParam(defaultValue = "0") int page,
                                  @RequestParam(defaultValue = "12") int size) {
        return doctors.search(q.trim(), specialtyId, city.trim(), PageRequest.of(page, Math.min(size, 100))).map(DoctorDto::of);
    }

    @GetMapping("/{id}")
    public DoctorDto get(@PathVariable Long id) { return DoctorDto.of(find(id)); }

    /** The doctor's own profile; created on first access from the JWT identity. */
    @GetMapping("/me")
    @Transactional
    public DoctorDto me(HttpServletRequest req) {
        CurrentUser u = CurrentUser.from(req).require("DOCTOR");
        return DoctorDto.of(doctors.findByUserId(u.id()).orElseGet(() ->
                doctors.save(Doctor.builder().userId(u.id()).name("Dr " + u.name()).build())));
    }

    @PutMapping("/me")
    @Transactional
    public DoctorDto update(HttpServletRequest req, @Valid @RequestBody UpdateDoctorRequest r) {
        CurrentUser u = CurrentUser.from(req).require("DOCTOR");
        Doctor d = doctors.findByUserId(u.id()).orElseGet(() -> Doctor.builder().userId(u.id()).build());
        d.setName(r.name()); d.setAddress(r.address()); d.setCity(r.city());
        d.setPhone(r.phone()); d.setBio(r.bio()); d.setFeeTnd(r.feeTnd());
        d.setSpecialty(r.specialtyId() == null ? null : specialties.findById(r.specialtyId())
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Spécialité inconnue")));
        return DoctorDto.of(doctors.save(d));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(HttpServletRequest req, @PathVariable Long id) {
        CurrentUser.from(req).require("ADMIN");
        doctors.delete(find(id));
    }

    @GetMapping("/{id}/slots")
    public List<SlotDto> slots(@PathVariable Long id, @RequestParam Instant from, @RequestParam Instant to) {
        find(id);
        return slotService.list(id, from, to);
    }

    private Doctor find(Long id) {
        return doctors.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Médecin introuvable"));
    }
}
