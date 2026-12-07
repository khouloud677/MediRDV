package tn.medical.appointment;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import com.fasterxml.jackson.databind.json.JsonMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import org.junit.jupiter.api.Test;

import java.io.InputStream;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * PRODUCER side of the messaging contract with notification-service (and analytics-service).
 * The contract is the JSON document event-contracts/appointment-created.json, shared with the consumer.
 * Fails if the event gains/loses a field or changes a field's JSON type.
 */
class AppointmentEventContractTest {

    private final ObjectMapper mapper = JsonMapper.builder().addModule(new JavaTimeModule())
            .disable(SerializationFeature.WRITE_DATES_AS_TIMESTAMPS).build();

    @Test
    void publishedEventMatchesTheContract() throws Exception {
        JsonNode contract;
        try (InputStream in = getClass().getResourceAsStream("/event-contracts/appointment-created.json")) {
            contract = mapper.readTree(in);
        }
        AppointmentEvent ev = new AppointmentEvent(AppointmentEvent.CREATED, 100L, 2L, "Khouloud Ben Ali", 3L,
                "Dr Sami Ben Salah", "Cardiologie", Instant.parse("2030-01-02T09:00:00Z"),
                Instant.parse("2030-01-02T09:30:00Z"), Instant.parse("2030-01-01T10:00:00Z"), "PATIENT");

        JsonNode actual = mapper.readTree(mapper.writeValueAsString(ev));

        assertThat(fieldNames(actual)).containsExactlyInAnyOrderElementsOf(fieldNames(contract));
        contract.fields().forEachRemaining(f ->
                assertThat(actual.get(f.getKey()).getNodeType()).as(f.getKey()).isEqualTo(f.getValue().getNodeType()));
        assertThat(actual).isEqualTo(contract);
        assertThat(ev.routingKey()).isEqualTo("appointment.created");
    }

    private List<String> fieldNames(JsonNode n) {
        List<String> l = new ArrayList<>();
        n.fieldNames().forEachRemaining(l::add);
        return l;
    }
}
