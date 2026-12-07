package tn.medical.notification;

import org.springframework.http.MediaType;
import org.springframework.http.codec.ServerSentEvent;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.time.Duration;

/** Identity comes from the X-User-Id header set by the gateway after JWT validation. */
@RestController
@RequestMapping("/notifications")
public class NotificationController {

    private final NotificationService service;
    public NotificationController(NotificationService service) { this.service = service; }

    @GetMapping
    public Flux<Notification> list(@RequestHeader("X-User-Id") Long userId) { return service.recent(userId); }

    @PostMapping("/{id}/read")
    public Mono<Void> read(@RequestHeader("X-User-Id") Long userId, @PathVariable Long id) {
        return service.markRead(id, userId);
    }

    @PostMapping("/read-all")
    public Mono<Void> readAll(@RequestHeader("X-User-Id") Long userId) { return service.markAllRead(userId); }

    /** Server-Sent Events: pushes each new notification to the connected user in real time. */
    @GetMapping(path = "/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public Flux<ServerSentEvent<Notification>> stream(@RequestHeader("X-User-Id") Long userId) {
        Flux<ServerSentEvent<Notification>> events = service.liveFor(userId)
                .map(n -> ServerSentEvent.<Notification>builder(n).event("notification").build());
        Flux<ServerSentEvent<Notification>> heartbeat = Flux.interval(Duration.ofSeconds(20))
                .map(i -> ServerSentEvent.<Notification>builder().comment("keepalive").build());
        return Flux.merge(events, heartbeat);
    }
}
