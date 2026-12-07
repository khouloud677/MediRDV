package tn.medical.appointment;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.core.Message;
import org.springframework.amqp.core.MessageBuilder;
import org.springframework.amqp.core.MessageProperties;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import tn.medical.appointment.Repositories.*;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.concurrent.TimeUnit;

/** Publishes pending outbox rows to RabbitMQ (notifications) and Kafka (analytics). At-least-once delivery. */
@Component
public class OutboxRelay {
    private static final Logger log = LoggerFactory.getLogger(OutboxRelay.class);

    private final OutboxRepository outbox;
    private final RabbitTemplate rabbit;
    private final KafkaTemplate<String, String> kafka;
    private final ObjectMapper mapper;
    private final String exchange;
    private final String topic;

    public OutboxRelay(OutboxRepository outbox, RabbitTemplate rabbit, KafkaTemplate<String, String> kafka,
                       ObjectMapper mapper, @Value("${app.messaging.exchange}") String exchange,
                       @Value("${app.messaging.kafka-topic}") String topic) {
        this.outbox = outbox; this.rabbit = rabbit; this.kafka = kafka; this.mapper = mapper;
        this.exchange = exchange; this.topic = topic;
    }

    @Scheduled(fixedDelay = 2000)
    @Transactional
    public void publishPending() {
        for (OutboxEvent e : outbox.findTop50ByPublishedAtIsNullOrderByIdAsc()) {
            try {
                AppointmentEvent ev = mapper.readValue(e.getPayload(), AppointmentEvent.class);
                Message msg = MessageBuilder.withBody(e.getPayload().getBytes(StandardCharsets.UTF_8))
                        .setContentType(MessageProperties.CONTENT_TYPE_JSON).build();
                rabbit.send(exchange, ev.routingKey(), msg);
                log.info("[FLOW][OUTBOX] RABBIT_SENT event={} appointmentId={} exchange={} routingKey={}",
                        ev.type(), e.getAggregateId(), exchange, ev.routingKey());
                kafka.send(topic, e.getAggregateId(), e.getPayload()).get(5, TimeUnit.SECONDS);
                log.info("[FLOW][OUTBOX] KAFKA_ACKNOWLEDGED event={} appointmentId={} topic={}",
                        ev.type(), e.getAggregateId(), topic);
                e.setPublishedAt(Instant.now());
            } catch (Exception ex) {
                log.warn("[FLOW][OUTBOX] PUBLISH_FAILED outboxId={} - retrying: {}", e.getId(), ex.toString());
                return;   // keep ordering: retry from this event on the next tick
            }
        }
    }
}
