package tn.medical.appointment;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.MediaType;
import org.springframework.web.client.RestClient;

import java.time.Instant;
import java.util.Map;

/** Client of doctor-service's reservation protocol. doctor-service is the only authority on slot state. */
public class DoctorClient {

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record SlotInfo(Long id, Long doctorId, Instant startTime, Instant endTime, String status) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record DoctorInfo(Long id, Long userId, String name, String specialtyName, String address, String city) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Reservation(String reservationId, Instant expiresAt, SlotInfo slot, DoctorInfo doctor) {}

    /** HTTP error answered by doctor-service (409 taken, 410 expired, 404 unknown...). */
    public static class DoctorCallException extends RuntimeException {
        private final int status;
        public DoctorCallException(int status) { super("doctor-service answered " + status); this.status = status; }
        public int status() { return status; }
    }

    private final RestClient rest;
    public DoctorClient(RestClient rest) { this.rest = rest; }

    public Reservation reserve(long slotId, long patientId) {
        return rest.post().uri("/slots/{id}/reservations", slotId)
                .contentType(MediaType.APPLICATION_JSON).body(Map.of("patientId", patientId))
                .retrieve().onStatus(HttpStatusCode::isError, (rq, rs) -> { throw new DoctorCallException(rs.getStatusCode().value()); })
                .body(Reservation.class);
    }

    public void confirm(long slotId, String reservationId, long appointmentId) {
        rest.post().uri("/slots/{id}/reservations/{rid}/confirm", slotId, reservationId)
                .contentType(MediaType.APPLICATION_JSON).body(Map.of("appointmentId", appointmentId))
                .retrieve().onStatus(HttpStatusCode::isError, (rq, rs) -> { throw new DoctorCallException(rs.getStatusCode().value()); })
                .toBodilessEntity();
    }

    public void release(long slotId, String reservationId) {
        rest.delete().uri("/slots/{id}/reservations/{rid}", slotId, reservationId)
                .retrieve().onStatus(HttpStatusCode::isError, (rq, rs) -> { throw new DoctorCallException(rs.getStatusCode().value()); })
                .toBodilessEntity();
    }

    public void unbook(long slotId, long appointmentId) {
        rest.delete().uri(b -> b.path("/slots/{id}/booking").queryParam("appointmentId", appointmentId).build(slotId))
                .retrieve().onStatus(HttpStatusCode::isError, (rq, rs) -> { throw new DoctorCallException(rs.getStatusCode().value()); })
                .toBodilessEntity();
    }
}
