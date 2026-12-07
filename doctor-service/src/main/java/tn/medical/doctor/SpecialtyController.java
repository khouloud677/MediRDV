package tn.medical.doctor;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import tn.medical.doctor.Dtos.SpecialtyRequest;
import tn.medical.doctor.Repositories.SpecialtyRepository;

import java.util.List;

@RestController
@RequestMapping("/specialties")
public class SpecialtyController {

    private final SpecialtyRepository repo;
    public SpecialtyController(SpecialtyRepository repo) { this.repo = repo; }

    @GetMapping
    public List<Specialty> list() { return repo.findAll(org.springframework.data.domain.Sort.by("name")); }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Specialty create(HttpServletRequest req, @Valid @RequestBody SpecialtyRequest r) {
        CurrentUser.from(req).require("ADMIN");
        if (repo.existsByNameIgnoreCase(r.name().trim())) throw new ApiException(HttpStatus.CONFLICT, "Cette spécialité existe déjà");
        return repo.save(new Specialty(null, r.name().trim()));
    }

    @PutMapping("/{id}")
    public Specialty rename(HttpServletRequest req, @PathVariable Long id, @Valid @RequestBody SpecialtyRequest r) {
        CurrentUser.from(req).require("ADMIN");
        Specialty s = repo.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Spécialité introuvable"));
        s.setName(r.name().trim());
        return repo.save(s);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(HttpServletRequest req, @PathVariable Long id) {
        CurrentUser.from(req).require("ADMIN");
        try { repo.deleteById(id); repo.flush(); }
        catch (org.springframework.dao.DataIntegrityViolationException e) {
            throw new ApiException(HttpStatus.CONFLICT, "Spécialité utilisée par des médecins");
        }
    }
}
