package tn.medical.auth;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import tn.medical.auth.Dtos.*;

import java.util.List;

@RestController
@RequestMapping("/auth")
public class AuthController {

    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final JwtService jwt;

    public AuthController(UserRepository users, PasswordEncoder encoder, JwtService jwt) {
        this.users = users; this.encoder = encoder; this.jwt = jwt;
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public AuthResponse register(@Valid @RequestBody RegisterRequest r) {
        if (r.role() == Role.ADMIN) throw new ApiException(HttpStatus.FORBIDDEN, "Rôle non autorisé");
        String email = r.email().trim().toLowerCase();
        if (users.existsByEmail(email)) throw new ApiException(HttpStatus.CONFLICT, "Cet e-mail est déjà utilisé");
        User u = users.save(User.builder().email(email).passwordHash(encoder.encode(r.password()))
                .role(r.role()).firstName(r.firstName()).lastName(r.lastName()).phone(r.phone()).build());
        return new AuthResponse(jwt.generate(u), UserDto.of(u));
    }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest r) {
        User u = users.findByEmail(r.email().trim().toLowerCase())
                .filter(x -> encoder.matches(r.password(), x.getPasswordHash()))
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "E-mail ou mot de passe incorrect"));
        if (!u.isEnabled()) throw new ApiException(HttpStatus.FORBIDDEN, "Compte désactivé");
        return new AuthResponse(jwt.generate(u), UserDto.of(u));
    }

    @GetMapping("/me")
    public UserDto me(@AuthenticationPrincipal Long id) {
        return UserDto.of(find(id));
    }

    @PutMapping("/me")
    public UserDto update(@AuthenticationPrincipal Long id, @Valid @RequestBody UpdateProfileRequest r) {
        User u = find(id);
        u.setFirstName(r.firstName()); u.setLastName(r.lastName());
        u.setPhone(r.phone()); u.setBirthDate(r.birthDate());
        return UserDto.of(users.save(u));
    }

    @GetMapping("/users")
    @PreAuthorize("hasRole('ADMIN')")
    public List<UserDto> list(@RequestParam Role role) {
        return users.findByRoleOrderByCreatedAtDesc(role).stream().map(UserDto::of).toList();
    }

    @PatchMapping("/users/{id}/enabled")
    @PreAuthorize("hasRole('ADMIN')")
    public UserDto setEnabled(@PathVariable Long id, @RequestBody EnabledRequest r) {
        User u = find(id);
        u.setEnabled(r.enabled());
        return UserDto.of(users.save(u));
    }

    private User find(Long id) {
        return users.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Utilisateur introuvable"));
    }
}
