package tn.medical.appointment;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;

import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;

/** Identity injected by the API gateway after JWT validation (X-User-* headers). */
public record CurrentUser(Long id, String role, String name, String email) {

    public static CurrentUser from(HttpServletRequest r) {
        String id = r.getHeader("X-User-Id");
        if (id == null) throw new ApiException(HttpStatus.UNAUTHORIZED, "Non authentifié");
        String name = r.getHeader("X-User-Name");
        return new CurrentUser(Long.valueOf(id), r.getHeader("X-User-Role"),
                name == null ? "" : URLDecoder.decode(name, StandardCharsets.UTF_8), r.getHeader("X-User-Email"));
    }

    public CurrentUser require(String... roles) {
        if (Arrays.stream(roles).noneMatch(x -> x.equals(role)))
            throw new ApiException(HttpStatus.FORBIDDEN, "Accès refusé");
        return this;
    }
}
