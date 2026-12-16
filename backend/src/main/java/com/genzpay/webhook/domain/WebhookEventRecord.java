package com.genzpay.webhook.domain;

import com.genzpay.common.persistence.AssignedIdEntity;
import com.genzpay.common.events.WebhookEventType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "webhook_events")
public class WebhookEventRecord extends AssignedIdEntity {

    @Id
    private UUID id;

    @Column(name = "merchant_id", nullable = false, updatable = false)
    private UUID merchantId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 40, updatable = false)
    private WebhookEventType type;

    @Column(nullable = false, updatable = false)
    private String payload;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected WebhookEventRecord() {
    }

    public WebhookEventRecord(UUID id, UUID merchantId, WebhookEventType type, String payload, Instant createdAt) {
        this.id = id;
        this.merchantId = merchantId;
        this.type = type;
        this.payload = payload;
        this.createdAt = createdAt;
    }

    @Override
    public UUID getId() {
        return id;
    }

    public WebhookEventType getType() {
        return type;
    }

    public String getPayload() {
        return payload;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
