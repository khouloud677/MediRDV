package tn.medical.analytics;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

import java.time.Instant;

/** Kafka consumer: keeps an append-only log of appointment events, aggregated on demand. */
@Component
public class EventConsumer {
    private static final Logger log = LoggerFactory.getLogger(EventConsumer.class);
    private final EventLogRepository repo;
    private final ObjectMapper mapper;

    public EventConsumer(EventLogRepository repo, ObjectMapper mapper) { this.repo = repo; this.mapper = mapper; }

    @KafkaListener(topics = "${app.kafka-topic}")
    public void on(String payload) throws Exception {
        JsonNode n = mapper.readTree(payload);
        String type = n.path("type").asText();
        long appointmentId = n.path("appointmentId").asLong();
        log.info("[FLOW][ANALYTICS] KAFKA_RECEIVED event={} appointmentId={}", type, appointmentId);
        repo.save(EventLog.builder()
                .type(type)
                .appointmentId(appointmentId)
                .doctorUserId(n.path("doctorUserId").asLong())
                .doctorName(n.path("doctorName").asText(null))
                .specialty(n.path("specialty").asText(null))
                .startTime(Instant.parse(n.path("startTime").asText()))
                .occurredAt(Instant.parse(n.path("occurredAt").asText()))
                .build());
        log.info("[FLOW][ANALYTICS] RECORDED event={} appointmentId={}", type, appointmentId);
    }
}
