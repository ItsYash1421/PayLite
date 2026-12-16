package com.genzpay.webhook.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.genzpay.common.events.WebhookEvent;
import com.genzpay.common.events.WebhookEventType;
import com.genzpay.webhook.domain.WebhookDelivery;
import com.genzpay.webhook.domain.WebhookEndpoint;
import com.genzpay.webhook.domain.WebhookEventRecord;
import com.genzpay.webhook.repository.WebhookDeliveryRepository;
import com.genzpay.webhook.repository.WebhookEndpointRepository;
import com.genzpay.webhook.repository.WebhookEventRecordRepository;
import java.time.Clock;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@Component
public class WebhookOutbox {

    private final WebhookEndpointRepository endpoints;
    private final WebhookEventRecordRepository events;
    private final WebhookDeliveryRepository deliveries;
    private final ObjectMapper objectMapper;
    private final Clock clock;

    public WebhookOutbox(WebhookEndpointRepository endpoints, WebhookEventRecordRepository events,
            WebhookDeliveryRepository deliveries, ObjectMapper objectMapper, Clock clock) {
        this.endpoints = endpoints;
        this.events = events;
        this.deliveries = deliveries;
        this.objectMapper = objectMapper;
        this.clock = clock;
    }

    @EventListener
    @Transactional(propagation = Propagation.MANDATORY)
    public void record(WebhookEvent event) {
        List<WebhookEndpoint> targets = endpoints.findByMerchantIdOrderByCreatedAt(event.merchantId()).stream()
                .filter(endpoint -> endpoint.wants(event.type()))
                .toList();
        store(event, targets);
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public WebhookDelivery recordTest(WebhookEndpoint endpoint) {
        WebhookEvent test = new WebhookEvent(endpoint.getMerchantId(), WebhookEventType.TEST,
                Map.of("message", "This is a test event from GenzPay"));
        return store(test, List.of(endpoint)).get(0);
    }

    private List<WebhookDelivery> store(WebhookEvent event, List<WebhookEndpoint> targets) {
        Instant now = clock.instant();
        UUID eventId = UUID.randomUUID();
        WebhookEventRecord record = events.save(
                new WebhookEventRecord(eventId, event.merchantId(), event.type(), body(eventId, event, now), now));
        return targets.stream().map(endpoint -> deliveries.save(new WebhookDelivery(record, endpoint, now))).toList();
    }

    private String body(UUID eventId, WebhookEvent event, Instant now) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("id", eventId);
        body.put("type", event.type().wireName());
        body.put("createdAt", now);
        body.put("merchantId", event.merchantId());
        body.put("data", event.data());
        try {
            return objectMapper.writeValueAsString(body);
        } catch (JsonProcessingException ex) {
            throw new IllegalStateException("Webhook payload could not be written", ex);
        }
    }
}
