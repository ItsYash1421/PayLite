package com.genzpay.webhook.service;

import com.genzpay.common.error.ApiException;
import com.genzpay.common.error.ErrorCode;
import com.genzpay.common.events.WebhookEventType;
import com.genzpay.webhook.api.WebhookDeliveryResponse;
import com.genzpay.webhook.api.WebhookEndpointRequest;
import com.genzpay.webhook.api.WebhookEndpointResponse;
import com.genzpay.webhook.api.WebhookSecretResponse;
import com.genzpay.webhook.domain.WebhookDelivery;
import com.genzpay.webhook.domain.WebhookEndpoint;
import com.genzpay.webhook.repository.WebhookEndpointRepository;
import java.time.Clock;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class WebhookEndpointService {

    private final WebhookEndpointRepository endpoints;
    private final WebhookOutbox outbox;
    private final WebhookSecrets secrets;
    private final WebhookProperties properties;
    private final Clock clock;

    public WebhookEndpointService(WebhookEndpointRepository endpoints, WebhookOutbox outbox, WebhookSecrets secrets,
            WebhookProperties properties, Clock clock) {
        this.endpoints = endpoints;
        this.outbox = outbox;
        this.secrets = secrets;
        this.properties = properties;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<WebhookEndpointResponse> list(UUID merchantId) {
        return endpoints.findByMerchantIdOrderByCreatedAt(merchantId).stream()
                .map(WebhookEndpointResponse::from)
                .toList();
    }

    @Transactional
    public WebhookSecretResponse create(UUID merchantId, WebhookEndpointRequest request) {
        if (endpoints.countByMerchantId(merchantId) >= properties.maxEndpoints()) {
            throw new ApiException(ErrorCode.TOO_MANY_WEBHOOK_ENDPOINTS,
                    "A merchant can have at most " + properties.maxEndpoints() + " webhook endpoints");
        }
        WebhookEndpoint endpoint = new WebhookEndpoint(merchantId, url(request), eventTypes(request),
                secrets.generate(), clock.instant());
        return WebhookSecretResponse.from(endpoints.save(endpoint));
    }

    @Transactional
    public WebhookEndpointResponse update(UUID merchantId, UUID endpointId, WebhookEndpointRequest request) {
        WebhookEndpoint endpoint = find(merchantId, endpointId);
        boolean enabled = request.enabled() == null ? endpoint.isEnabled() : request.enabled();
        endpoint.change(url(request), eventTypes(request), enabled, clock.instant());
        return WebhookEndpointResponse.from(endpoint);
    }

    @Transactional
    public WebhookSecretResponse rollSecret(UUID merchantId, UUID endpointId) {
        WebhookEndpoint endpoint = find(merchantId, endpointId);
        endpoint.rollSecret(secrets.generate(), clock.instant());
        return WebhookSecretResponse.from(endpoint);
    }

    @Transactional
    public WebhookDeliveryResponse sendTest(UUID merchantId, UUID endpointId) {
        WebhookEndpoint endpoint = find(merchantId, endpointId);
        if (!endpoint.isEnabled()) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "Turn the endpoint on before sending a test");
        }
        WebhookDelivery delivery = outbox.recordTest(endpoint);
        return WebhookDeliveryResponse.from(delivery, endpoint.getUrl());
    }

    private WebhookEndpoint find(UUID merchantId, UUID endpointId) {
        return endpoints.findByIdAndMerchantId(endpointId, merchantId)
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "Webhook endpoint not found"));
    }

    private String url(WebhookEndpointRequest request) {
        return WebhookUrls.check(request.url(), properties.allowPrivateUrls());
    }

    private static List<WebhookEventType> eventTypes(WebhookEndpointRequest request) {
        if (request.eventTypes().stream().anyMatch(type -> type == null || !type.isSubscribable())) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "Pick events from the list");
        }
        return request.eventTypes().stream().distinct().toList();
    }
}
