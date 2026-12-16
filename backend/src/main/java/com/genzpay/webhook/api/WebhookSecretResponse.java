package com.genzpay.webhook.api;

import com.genzpay.webhook.domain.WebhookEndpoint;

public record WebhookSecretResponse(WebhookEndpointResponse endpoint, String secret) {

    public static WebhookSecretResponse from(WebhookEndpoint endpoint) {
        return new WebhookSecretResponse(WebhookEndpointResponse.from(endpoint), endpoint.getSecret());
    }
}
