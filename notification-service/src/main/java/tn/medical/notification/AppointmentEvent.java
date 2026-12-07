package tn.medical.notification;

import java.time.Instant;

/** The consumer's own view of the event published by appointment-service (pinned by the messaging contract). */
public record AppointmentEvent(
        String type, Long appointmentId, Long patientId, String patientName, Long doctorUserId,
        String doctorName, String specialty, Instant startTime, Instant endTime, Instant occurredAt, String actorRole) {}
