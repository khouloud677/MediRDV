package tn.medical.notification;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import org.junit.jupiter.api.Test;

import java.io.InputStream;
import java.time.Instant;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * CONSUMER side of the messaging contract: the exact JSON the producer promises to publish
 * (event-contracts/appointment-created.json, same file as in appointment-service) must be understood here.
 * This mapper is STRICT (fails on unknown properties), so any new field must be agreed in the contract first.
 */
class NotificationEventContractTest {

    private final ObjectMapper strict = new ObjectMapper().registerModule(new JavaTimeModule());

    @Test
    void consumerUnderstandsTheContractedPayload() throws Exception {
        AppointmentEvent ev;
        try (InputStream in = getClass().getResourceAsStream("/event-contracts/appointment-created.json")) {
            ev = strict.readValue(in, AppointmentEvent.class);
        }
        assertThat(ev.type()).isEqualTo("APPOINTMENT_CREATED");
        assertThat(ev.appointmentId()).isEqualTo(100L);
        assertThat(ev.patientId()).isEqualTo(2L);
        assertThat(ev.doctorUserId()).isEqualTo(3L);
        assertThat(ev.startTime()).isEqualTo(Instant.parse("2030-01-02T09:00:00Z"));

        List<Notification> out = NotificationService.build(ev);
        assertThat(out).hasSize(2);
        assertThat(out.get(0).getRecipientId()).isEqualTo(2L);
        assertThat(out.get(0).getMessage()).contains("Dr Sami Ben Salah").contains("confirmé").contains("10:00"); // 09:00Z = 10:00 Tunis
        assertThat(out.get(1).getRecipientId()).isEqualTo(3L);
        assertThat(out.get(1).getMessage()).contains("Khouloud Ben Ali");
    }
}
