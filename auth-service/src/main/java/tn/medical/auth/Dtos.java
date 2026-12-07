package tn.medical.auth;

import jakarta.validation.constraints.*;

import java.time.Instant;
import java.time.LocalDate;

public final class Dtos {
    private Dtos() {}

    public record RegisterRequest(
            @Email @NotBlank String email,
            @NotBlank @Size(min = 6, max = 72) String password,
            @NotBlank String firstName,
            @NotBlank String lastName,
            String phone,
            @NotNull Role role) {}

    public record LoginRequest(@NotBlank String email, @NotBlank String password) {}

    public record UpdateProfileRequest(
            @NotBlank String firstName, @NotBlank String lastName, String phone, LocalDate birthDate) {}

    public record EnabledRequest(boolean enabled) {}

    public record UserDto(Long id, String email, Role role, String firstName, String lastName,
                          String phone, LocalDate birthDate, boolean enabled, Instant createdAt) {
        public static UserDto of(User u) {
            return new UserDto(u.getId(), u.getEmail(), u.getRole(), u.getFirstName(), u.getLastName(),
                    u.getPhone(), u.getBirthDate(), u.isEnabled(), u.getCreatedAt());
        }
    }

    public record AuthResponse(String token, UserDto user) {}
}
