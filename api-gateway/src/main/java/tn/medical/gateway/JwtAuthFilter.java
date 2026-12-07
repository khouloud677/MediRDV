package tn.medical.gateway;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.cloud.gateway.filter.GlobalFilter;
import org.springframework.core.Ordered;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.server.reactive.ServerHttpRequest;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

import javax.crypto.SecretKey;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;

/**
 * Validates the JWT once, at the edge. Downstream services receive trusted
 * X-User-* headers (client-supplied copies are always stripped).
 */
@Component
public class JwtAuthFilter implements GlobalFilter, Ordered {

    private final SecretKey key;

    public JwtAuthFilter(@Value("${jwt.secret}") String secret) {
        this.key = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
    }

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, GatewayFilterChain chain) {
        ServerHttpRequest req = exchange.getRequest();
        String path = req.getURI().getPath();

        if (req.getMethod() == HttpMethod.OPTIONS) return chain.filter(exchange);

        // Internal endpoints (slot reservation saga) are never reachable from outside.
        if (path.matches("^/api/slots/[^/]+/(reservations|booking).*")) {
            return reject(exchange, HttpStatus.FORBIDDEN);
        }

        boolean isPublic = path.equals("/api/auth/login") || path.equals("/api/auth/register")
                || path.startsWith("/actuator");
        if (isPublic) return chain.filter(exchange);

        String header = req.getHeaders().getFirst("Authorization");
        if (header == null || !header.startsWith("Bearer ")) return reject(exchange, HttpStatus.UNAUTHORIZED);

        Claims claims;
        try {
            claims = Jwts.parser().verifyWith(key).build().parseSignedClaims(header.substring(7)).getPayload();
        } catch (Exception e) {
            return reject(exchange, HttpStatus.UNAUTHORIZED);
        }

        String role = claims.get("role", String.class);
        if (path.startsWith("/api/analytics") && !"ADMIN".equals(role)) {
            return reject(exchange, HttpStatus.FORBIDDEN);
        }

        ServerHttpRequest mutated = req.mutate().headers(h -> {
            h.remove("X-User-Id"); h.remove("X-User-Role"); h.remove("X-User-Name"); h.remove("X-User-Email");
            h.add("X-User-Id", claims.getSubject());
            h.add("X-User-Role", role);
            h.add("X-User-Email", claims.get("email", String.class));
            h.add("X-User-Name", URLEncoder.encode(String.valueOf(claims.get("name")), StandardCharsets.UTF_8));
        }).build();
        return chain.filter(exchange.mutate().request(mutated).build());
    }

    private Mono<Void> reject(ServerWebExchange exchange, HttpStatus status) {
        exchange.getResponse().setStatusCode(status);
        return exchange.getResponse().setComplete();
    }

    @Override
    public int getOrder() { return -1; }
}
