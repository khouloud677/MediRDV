package tn.medical.doctor;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

@Entity
@Table(name = "slots", uniqueConstraints = @UniqueConstraint(columnNames = {"doctor_id", "start_time"}))
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Slot {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false)
    private Long doctorId;
    @Column(nullable = false)
    private Instant startTime;
    @Column(nullable = false)
    private Instant endTime;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private SlotStatus status = SlotStatus.AVAILABLE;

    @Column(length = 36)
    private String reservationId;
    private Long reservedBy;
    private Instant reservedUntil;
    private Long appointmentId;
}
