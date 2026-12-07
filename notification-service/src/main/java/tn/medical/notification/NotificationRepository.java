package tn.medical.notification;

import org.springframework.data.r2dbc.repository.Modifying;
import org.springframework.data.r2dbc.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.data.repository.reactive.ReactiveCrudRepository;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

public interface NotificationRepository extends ReactiveCrudRepository<Notification, Long> {

    Flux<Notification> findTop50ByRecipientIdOrderByCreatedAtDesc(Long recipientId);

    @Modifying
    @Query("UPDATE notifications SET is_read = true WHERE id = :id AND recipient_id = :uid")
    Mono<Integer> markRead(@Param("id") Long id, @Param("uid") Long uid);

    @Modifying
    @Query("UPDATE notifications SET is_read = true WHERE recipient_id = :uid AND is_read = false")
    Mono<Integer> markAllRead(@Param("uid") Long uid);
}
