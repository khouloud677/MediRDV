package tn.medical.analytics;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

@Entity
@Table(name = "event_log", indexes = @Index(columnList = "type"))
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class EventLog {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String type;
    private Long appointmentId;
    private Long doctorUserId;
    private String doctorName;
    private String specialty;
    private Instant startTime;
    private Instant occurredAt;
}
