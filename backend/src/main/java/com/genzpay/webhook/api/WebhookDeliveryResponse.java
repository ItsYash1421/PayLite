package com.genzpay.webhook.api;

import com.genzpay.common.events.WebhookEventType;
import com.genzpay.webhook.domain.DeliveryStatus;
import com.genzpay.webhook.domain.WebhookDelivery;
import java.time.Instant;
import java.util.UUID;

public record WebhookDeliveryResponse(
        UUID id,
        UUID eventId,
        WebhookEventType eventType,
        UUID endpointId,
        String endpointUrl,
        DeliveryStatus status,
        int attempts,
        Integer lastStatusCode,
        String lastError,
        Instant nextAttemptAt,
        Instant deliveredAt,
        Instant createdAt) {

    public static WebhookDeliveryResponse from(WebhookDelivery delivery, String endpointUrl) {
        return new WebhookDeliveryResponse(delivery.getId(), delivery.getEventId(), delivery.getEventType(),
                delivery.getEndpointId(), endpointUrl, delivery.getStatus(), delivery.getAttempts(),
                delivery.getLastStatusCode(), delivery.getLastError(),
                delivery.getStatus().isWaiting() ? delivery.getNextAttemptAt() : null, delivery.getDeliveredAt(),
                delivery.getCreatedAt());
    }
}
