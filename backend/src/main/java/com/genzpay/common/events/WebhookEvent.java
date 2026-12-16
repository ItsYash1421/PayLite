package com.genzpay.common.events;

import java.util.Map;
import java.util.UUID;

public record WebhookEvent(UUID merchantId, WebhookEventType type, Map<String, Object> data) {
}
