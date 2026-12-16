package com.genzpay.webhook.api;

import java.util.List;

public record WebhookDeliveryDetailResponse(WebhookDeliveryResponse delivery, String payload,
        List<WebhookAttemptResponse> attempts) {
}
