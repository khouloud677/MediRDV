package tn.medical.notification;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;
import reactor.core.publisher.Sinks;

import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;

@Service
public class NotificationService {
    private static final Logger log = LoggerFactory.getLogger(NotificationService.class);
    private static final DateTimeFormatter FMT =
            DateTimeFormatter.ofPattern("EEEE d MMMM 'à' HH:mm", Locale.FRENCH).withZone(ZoneId.of("Africa/Tunis"));

    private final NotificationRepository repo;
    private final Sinks.Many<Notification> live = Sinks.many().multicast().directBestEffort();

    public NotificationService(NotificationRepository repo) { this.repo = repo; }

    /** RabbitMQ consumer. Blocking here is fine: it runs on the AMQP listener thread, not on an event loop. */
    @RabbitListener(queues = "${app.messaging.queue}")
    public void onEvent(AppointmentEvent ev) {
        log.info("[FLOW][NOTIFICATION] RABBIT_RECEIVED event={} appointmentId={}", ev.type(), ev.appointmentId());
        List<Notification> list = build(ev);
        repo.saveAll(list).doOnNext(this::emit).then().block();
        log.info("[FLOW][NOTIFICATION] SAVED event={} count={} appointmentId={}",
                ev.type(), list.size(), ev.appointmentId());
    }

    /** One message for the patient, one for the doctor. Pure function: easy to unit test. */
    static List<Notification> build(AppointmentEvent ev) {
        String when = FMT.format(ev.startTime());
        String toPatient, toDoctor;
        switch (ev.type()) {
            case "APPOINTMENT_CREATED" -> {
                toPatient = "Votre rendez-vous avec " + ev.doctorName() + " (" + ev.specialty() + ") est confirmé : " + when + ".";
                toDoctor = "Nouveau rendez-vous : " + ev.patientName() + ", " + when + ".";
            }
            case "APPOINTMENT_CANCELLED" -> {
                toPatient = "Votre rendez-vous du " + when + " avec " + ev.doctorName() + " a été annulé.";
                toDoctor = "Le rendez-vous de " + ev.patientName() + " du " + when + " a été annulé.";
            }
            case "APPOINTMENT_RESCHEDULED" -> {
                toPatient = "Votre rendez-vous avec " + ev.doctorName() + " est déplacé au " + when + ".";
                toDoctor = "Le rendez-vous de " + ev.patientName() + " est déplacé au " + when + ".";
            }
            default -> { return List.of(); }
        }
        Instant now = Instant.now();
        return List.of(
                Notification.builder().recipientId(ev.patientId()).type(ev.type()).message(toPatient)
                        .appointmentId(ev.appointmentId()).createdAt(now).build(),
                Notification.builder().recipientId(ev.doctorUserId()).type(ev.type()).message(toDoctor)
                        .appointmentId(ev.appointmentId()).createdAt(now).build());
    }

    private synchronized void emit(Notification n) {
        Sinks.EmitResult result = live.tryEmitNext(n);
        log.info("[FLOW][NOTIFICATION] SSE_BROADCAST recipientId={} appointmentId={} result={}",
                n.getRecipientId(), n.getAppointmentId(), result);
    }

    public Flux<Notification> liveFor(Long userId) {
        return live.asFlux().filter(n -> userId.equals(n.getRecipientId()));
    }

    public Flux<Notification> recent(Long userId) { return repo.findTop50ByRecipientIdOrderByCreatedAtDesc(userId); }
    public Mono<Void> markRead(Long id, Long userId) { return repo.markRead(id, userId).then(); }
    public Mono<Void> markAllRead(Long userId) { return repo.markAllRead(userId).then(); }
}
