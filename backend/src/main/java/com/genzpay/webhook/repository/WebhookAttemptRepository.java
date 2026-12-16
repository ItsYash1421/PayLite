package com.genzpay.webhook.repository;

import com.genzpay.webhook.domain.WebhookAttempt;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface WebhookAttemptRepository extends JpaRepository<WebhookAttempt, UUID> {

    List<WebhookAttempt> findByDeliveryIdOrderByAttemptDesc(UUID deliveryId);
}
