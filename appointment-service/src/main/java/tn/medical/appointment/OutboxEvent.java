package tn.medical.appointment;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

/** Transactional outbox: written in the same local transaction as the appointment change. */
@Entity
@Table(name = "outbox")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class OutboxEvent {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String type;
    private String aggregateId;
    @Column(columnDefinition = "text")
    private String payload;
    @Builder.Default
    private Instant createdAt = Instant.now();
    private Instant publishedAt;
}
