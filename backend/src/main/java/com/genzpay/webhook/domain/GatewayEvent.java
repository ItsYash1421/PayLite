package com.genzpay.webhook.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "gateway_events")
public class GatewayEvent {

    @Id
    @Column(length = 100)
    private String id;

    @Column(nullable = false, length = 20)
    private String provider;

    @Column(nullable = false, length = 60)
    private String type;

    @Column(nullable = false, columnDefinition = "text")
    private String payload;

    @Enumerated(EnumType.STRING)
    @Column(length = 30)
    private WebhookOutcome outcome;

    @Column(name = "received_at", nullable = false, insertable = false, updatable = false)
    private Instant receivedAt;

    protected GatewayEvent() {
    }

    public String getId() {
        return id;
    }

    public String getProvider() {
        return provider;
    }

    public String getType() {
        return type;
    }

    public String getPayload() {
        return payload;
    }

    public WebhookOutcome getOutcome() {
        return outcome;
    }

    public Instant getReceivedAt() {
        return receivedAt;
    }
}
