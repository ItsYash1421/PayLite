package com.genzpay.webhook.api;

import com.genzpay.common.events.WebhookEventType;
import com.genzpay.webhook.domain.WebhookEndpoint;
import com.genzpay.webhook.service.WebhookSecrets;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record WebhookEndpointResponse(UUID id, String url, List<WebhookEventType> eventTypes, boolean enabled,
        String secretHint, Instant createdAt) {

    public static WebhookEndpointResponse from(WebhookEndpoint endpoint) {
        return new WebhookEndpointResponse(endpoint.getId(), endpoint.getUrl(), endpoint.eventTypes(),
                endpoint.isEnabled(), WebhookSecrets.hint(endpoint.getSecret()), endpoint.getCreatedAt());
    }
}
