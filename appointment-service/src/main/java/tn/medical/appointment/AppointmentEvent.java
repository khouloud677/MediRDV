package tn.medical.appointment;

import java.time.Instant;

/**
 * Event published to RabbitMQ (notifications) and Kafka (analytics).
 * The shape is pinned by src/test/resources/event-contracts/*.json (messaging contract).
 */
public record AppointmentEvent(
        String type,            // APPOINTMENT_CREATED | APPOINTMENT_CANCELLED | APPOINTMENT_RESCHEDULED
        Long appointmentId,
        Long patientId,
        String patientName,
        Long doctorUserId,
        String doctorName,
        String specialty,
        Instant startTime,
        Instant endTime,
        Instant occurredAt,
        String actorRole) {

    public static final String CREATED = "APPOINTMENT_CREATED";
    public static final String CANCELLED = "APPOINTMENT_CANCELLED";
    public static final String RESCHEDULED = "APPOINTMENT_RESCHEDULED";

    public static AppointmentEvent of(String type, Appointment a, String actorRole) {
        return new AppointmentEvent(type, a.getId(), a.getPatientId(), a.getPatientName(), a.getDoctorUserId(),
                a.getDoctorName(), a.getSpecialty(), a.getStartTime(), a.getEndTime(), Instant.now(), actorRole);
    }

    /** "APPOINTMENT_CREATED" -> "appointment.created" */
    public String routingKey() { return type.toLowerCase().replace('_', '.'); }
}
