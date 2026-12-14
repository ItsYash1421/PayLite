package com.genzpay.webhook.api;

import com.genzpay.webhook.domain.WebhookOutcome;

public record WebhookAck(WebhookOutcome outcome) {
}
