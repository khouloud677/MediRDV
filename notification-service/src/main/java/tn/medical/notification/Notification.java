package tn.medical.notification;

import lombok.*;
import org.springframework.data.annotation.Id;
import org.springframework.data.relational.core.mapping.Column;
import org.springframework.data.relational.core.mapping.Table;

import java.time.Instant;

@Table("notifications")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Notification {
    @Id
    private Long id;
    private Long recipientId;
    private String type;
    private String message;
    private Long appointmentId;
    @Column("is_read")
    private boolean read;
    private Instant createdAt;
}
