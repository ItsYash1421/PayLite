package com.genzpay.webhook.api;

import com.genzpay.common.events.WebhookEventType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import java.util.List;

public record WebhookEndpointRequest(@NotBlank String url, @NotEmpty List<WebhookEventType> eventTypes,
        Boolean enabled) {
}
