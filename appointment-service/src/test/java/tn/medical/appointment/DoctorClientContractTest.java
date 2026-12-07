package tn.medical.appointment;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.cloud.contract.stubrunner.spring.AutoConfigureStubRunner;
import org.springframework.cloud.contract.stubrunner.spring.StubRunnerProperties.StubsMode;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.client.RestClient;
import tn.medical.appointment.DoctorClient.DoctorCallException;

import java.time.Instant;

import static org.assertj.core.api.Assertions.*;

/**
 * CONSUMER side of the REST contract with doctor-service.
 * WireMock stubs are generated from doctor-service's contracts (artifact doctor-service:stubs).
 * Build doctor-service first: `mvn install` from the root does it in the right order.
 */
@SpringBootTest(classes = DoctorClientContractTest.Cfg.class)
@AutoConfigureStubRunner(ids = "tn.medical:doctor-service:+:stubs:8090", stubsMode = StubsMode.LOCAL)
class DoctorClientContractTest {

    @Configuration
    static class Cfg {}

    private static final String RID = "11111111-1111-1111-1111-111111111111";
    private static final String RID_EXPIRED = "22222222-2222-2222-2222-222222222222";

    private final DoctorClient client = new DoctorClient(RestClient.builder().baseUrl("http://localhost:8090").build());

    @Test
    void reservingAFreeSlotReturnsTokenExpiryAndDoctorSnapshot() {
        var r = client.reserve(1L, 7L);
        assertThat(r.reservationId()).isEqualTo(RID);
        assertThat(r.expiresAt()).isEqualTo(Instant.parse("2030-01-01T00:00:00Z"));
        assertThat(r.slot().startTime()).isEqualTo(Instant.parse("2030-01-02T09:00:00Z"));
        assertThat(r.doctor().name()).isEqualTo("Dr Sami Ben Salah");
        assertThat(r.doctor().specialtyName()).isEqualTo("Cardiologie");
    }

    @Test
    void reservingATakenSlotYields409() {
        assertThatThrownBy(() -> client.reserve(2L, 7L))
                .isInstanceOf(DoctorCallException.class)
                .extracting(e -> ((DoctorCallException) e).status()).isEqualTo(409);
    }

    @Test
    void confirmingALiveReservationSucceeds() {
        assertThatCode(() -> client.confirm(1L, RID, 100L)).doesNotThrowAnyException();
    }

    @Test
    void confirmingAnExpiredReservationYields410() {
        assertThatThrownBy(() -> client.confirm(3L, RID_EXPIRED, 100L))
                .isInstanceOf(DoctorCallException.class)
                .extracting(e -> ((DoctorCallException) e).status()).isEqualTo(410);
    }

    @Test
    void releaseAndUnbookAreAccepted() {
        assertThatCode(() -> client.release(1L, RID)).doesNotThrowAnyException();
        assertThatCode(() -> client.unbook(1L, 100L)).doesNotThrowAnyException();
    }
}
