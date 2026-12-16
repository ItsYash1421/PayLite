package com.genzpay.webhook.domain;

import com.genzpay.common.events.WebhookEventType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Entity
@Table(name = "webhook_endpoints")
public class WebhookEndpoint {

    @Id
    private UUID id;

    @Column(name = "merchant_id", nullable = false, updatable = false)
    private UUID merchantId;

    @Column(nullable = false, length = 500)
    private String url;

    @Column(nullable = false, length = 80)
    private String secret;

    @JdbcTypeCode(SqlTypes.ARRAY)
    @Column(name = "event_types", nullable = false)
    private String[] eventTypes;

    @Column(nullable = false)
    private boolean enabled;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected WebhookEndpoint() {
    }

    public WebhookEndpoint(UUID merchantId, String url, List<WebhookEventType> eventTypes, String secret,
            Instant now) {
        this.id = UUID.randomUUID();
        this.merchantId = merchantId;
        this.secret = secret;
        this.enabled = true;
        this.createdAt = now;
        change(url, eventTypes, true, now);
    }

    public void change(String newUrl, List<WebhookEventType> newEventTypes, boolean newEnabled, Instant now) {
        this.url = newUrl;
        this.eventTypes = newEventTypes.stream().distinct().map(Enum::name).toArray(String[]::new);
        this.enabled = newEnabled;
        this.updatedAt = now;
    }

    public void rollSecret(String newSecret, Instant now) {
        this.secret = newSecret;
        this.updatedAt = now;
    }

    public boolean wants(WebhookEventType type) {
        return enabled && Arrays.asList(eventTypes).contains(type.name());
    }

    public List<WebhookEventType> eventTypes() {
        return Arrays.stream(eventTypes).map(WebhookEventType::valueOf).toList();
    }

    public UUID getId() {
        return id;
    }

    public UUID getMerchantId() {
        return merchantId;
    }

    public String getUrl() {
        return url;
    }

    public String getSecret() {
        return secret;
    }

    public boolean isEnabled() {
        return enabled;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
