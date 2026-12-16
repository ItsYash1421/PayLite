package com.genzpay.webhook.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "webhook_attempts")
public class WebhookAttempt {

    private static final int MAX_TEXT = 500;
    private static final int MAX_BODY = 1000;

    @Id
    private UUID id;

    @Column(name = "delivery_id", nullable = false, updatable = false)
    private UUID deliveryId;

    @Column(nullable = false, updatable = false)
    private int attempt;

    @Column(name = "attempted_at", nullable = false, updatable = false)
    private Instant attemptedAt;

    @Column(name = "status_code", updatable = false)
    private Integer statusCode;

    @Column(length = MAX_TEXT, updatable = false)
    private String error;

    @Column(name = "duration_ms", nullable = false, updatable = false)
    private int durationMs;

    @Column(name = "response_body", length = MAX_BODY, updatable = false)
    private String responseBody;

    protected WebhookAttempt() {
    }

    WebhookAttempt(UUID deliveryId, int attempt, Instant attemptedAt, AttemptResult result) {
        this.id = UUID.randomUUID();
        this.deliveryId = deliveryId;
        this.attempt = attempt;
        this.attemptedAt = attemptedAt;
        this.statusCode = result.statusCode();
        this.error = clip(result.error(), MAX_TEXT);
        this.durationMs = (int) Math.min(result.durationMillis(), Integer.MAX_VALUE);
        this.responseBody = clip(result.responseBody(), MAX_BODY);
    }

    static String clip(String text, int max) {
        return text == null || text.length() <= max ? text : text.substring(0, max);
    }

    public int getAttempt() {
        return attempt;
    }

    public Instant getAttemptedAt() {
        return attemptedAt;
    }

    public Integer getStatusCode() {
        return statusCode;
    }

    public String getError() {
        return error;
    }

    public int getDurationMs() {
        return durationMs;
    }

    public String getResponseBody() {
        return responseBody;
    }
}
