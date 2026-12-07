package tn.medical.appointment;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

@Entity
@Table(name = "appointments", uniqueConstraints = @UniqueConstraint(columnNames = {"patient_id", "idempotency_key"}))
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Appointment {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long patientId;
    private String patientName;
    private String patientEmail;

    // Snapshot of the doctor at booking time: the UI never needs extra calls to render an appointment.
    private Long doctorId;
    private Long doctorUserId;
    private String doctorName;
    private String specialty;
    private String address;
    private String city;

    private Long slotId;
    private String reservationId;
    private Instant startTime;
    private Instant endTime;

    @Enumerated(EnumType.STRING)
    private AppointmentStatus status;

    @Column(name = "idempotency_key")
    private String idempotencyKey;

    @Builder.Default
    private Instant createdAt = Instant.now();
}
