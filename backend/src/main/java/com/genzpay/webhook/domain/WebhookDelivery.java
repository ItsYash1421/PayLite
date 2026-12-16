package com.genzpay.webhook.domain;

import com.genzpay.common.persistence.AssignedIdEntity;
import com.genzpay.common.error.ApiException;
import com.genzpay.common.error.ErrorCode;
import com.genzpay.common.events.WebhookEventType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.time.Duration;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

@Entity
@Table(name = "webhook_deliveries")
public class WebhookDelivery extends AssignedIdEntity {

    @Id
    private UUID id;

    @Column(name = "event_id", nullable = false, updatable = false)
    private UUID eventId;

    @Column(name = "endpoint_id", nullable = false, updatable = false)
    private UUID endpointId;

    @Column(name = "merchant_id", nullable = false, updatable = false)
    private UUID merchantId;

    @Enumerated(EnumType.STRING)
    @Column(name = "event_type", nullable = false, length = 40, updatable = false)
    private WebhookEventType eventType;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private DeliveryStatus status;

    @Column(nullable = false)
    private int attempts;

    @Column(name = "next_attempt_at")
    private Instant nextAttemptAt;

    @Column(name = "last_attempt_at")
    private Instant lastAttemptAt;

    @Column(name = "last_status_code")
    private Integer lastStatusCode;

    @Column(name = "last_error", length = 500)
    private String lastError;

    @Column(name = "delivered_at")
    private Instant deliveredAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Version
    private Long version;

    protected WebhookDelivery() {
    }

    public WebhookDelivery(WebhookEventRecord event, WebhookEndpoint endpoint, Instant now) {
        this.id = UUID.randomUUID();
        this.eventId = event.getId();
        this.endpointId = endpoint.getId();
        this.merchantId = endpoint.getMerchantId();
        this.eventType = event.getType();
        this.status = DeliveryStatus.PENDING;
        this.nextAttemptAt = now;
        this.createdAt = now;
    }

    public WebhookAttempt recordAttempt(AttemptResult result, Instant now, Optional<Duration> retryDelay) {
        attempts++;
        lastAttemptAt = now;
        lastStatusCode = result.statusCode();
        lastError = WebhookAttempt.clip(result.error(), 500);
        if (result.succeeded()) {
            moveTo(DeliveryStatus.SUCCEEDED);
            deliveredAt = now;
            nextAttemptAt = null;
        } else if (retryDelay.isPresent()) {
            moveTo(DeliveryStatus.RETRYING);
            nextAttemptAt = now.plus(retryDelay.get());
        } else {
            moveTo(DeliveryStatus.DEAD);
            nextAttemptAt = null;
        }
        return new WebhookAttempt(id, attempts, now, result);
    }

    public void retryNow(Instant now) {
        moveTo(DeliveryStatus.PENDING);
        nextAttemptAt = now;
    }

    public void abandon(String reason) {
        moveTo(DeliveryStatus.DEAD);
        lastError = reason;
        nextAttemptAt = null;
    }

    private void moveTo(DeliveryStatus next) {
        if (!status.canMoveTo(next)) {
            throw new ApiException(ErrorCode.INVALID_DELIVERY_STATE,
                    "Delivery cannot move from " + status + " to " + next);
        }
        status = next;
    }

    @Override
    public UUID getId() {
        return id;
    }

    public UUID getEventId() {
        return eventId;
    }

    public UUID getEndpointId() {
        return endpointId;
    }

    public UUID getMerchantId() {
        return merchantId;
    }

    public WebhookEventType getEventType() {
        return eventType;
    }

    public DeliveryStatus getStatus() {
        return status;
    }

    public int getAttempts() {
        return attempts;
    }

    public Instant getNextAttemptAt() {
        return nextAttemptAt;
    }

    public Instant getLastAttemptAt() {
        return lastAttemptAt;
    }

    public Integer getLastStatusCode() {
        return lastStatusCode;
    }

    public String getLastError() {
        return lastError;
    }

    public Instant getDeliveredAt() {
        return deliveredAt;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
