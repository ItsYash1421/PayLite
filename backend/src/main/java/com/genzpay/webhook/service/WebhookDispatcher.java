package com.genzpay.webhook.service;

import com.genzpay.webhook.domain.AttemptResult;
import com.genzpay.webhook.domain.WebhookDelivery;
import com.genzpay.webhook.domain.WebhookEndpoint;
import com.genzpay.webhook.domain.WebhookEventRecord;
import com.genzpay.webhook.repository.DeliveryClaims;
import com.genzpay.webhook.repository.WebhookAttemptRepository;
import com.genzpay.webhook.repository.WebhookDeliveryRepository;
import com.genzpay.webhook.repository.WebhookEndpointRepository;
import com.genzpay.webhook.repository.WebhookEventRecordRepository;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;

@Component
public class WebhookDispatcher {

    private static final Logger log = LoggerFactory.getLogger(WebhookDispatcher.class);

    private final DeliveryClaims claims;
    private final WebhookDeliveryRepository deliveries;
    private final WebhookEndpointRepository endpoints;
    private final WebhookEventRecordRepository events;
    private final WebhookAttemptRepository attempts;
    private final WebhookSender sender;
    private final WebhookProperties properties;
    private final TransactionTemplate transactions;
    private final Clock clock;

    public WebhookDispatcher(DeliveryClaims claims, WebhookDeliveryRepository deliveries,
            WebhookEndpointRepository endpoints, WebhookEventRecordRepository events,
            WebhookAttemptRepository attempts, WebhookSender sender, WebhookProperties properties,
            TransactionTemplate transactions, Clock clock) {
        this.claims = claims;
        this.deliveries = deliveries;
        this.endpoints = endpoints;
        this.events = events;
        this.attempts = attempts;
        this.sender = sender;
        this.properties = properties;
        this.transactions = transactions;
        this.clock = clock;
    }

    @Scheduled(fixedDelayString = "${genzpay.webhooks.dispatch-interval}",
            initialDelayString = "${genzpay.webhooks.dispatch-interval}")
    public void dispatchDuePeriodically() {
        dispatchDue();
    }

    public int dispatchDue() {
        Instant now = clock.instant();
        List<UUID> claimed = transactions.execute(
                status -> claims.claimDue(now, now.plus(properties.lease()), properties.batchSize()));
        claimed.forEach(this::deliverSafely);
        return claimed.size();
    }

    private void deliverSafely(UUID deliveryId) {
        try {
            deliver(deliveryId);
        } catch (RuntimeException ex) {
            log.warn("Webhook delivery {} could not be sent", deliveryId, ex);
        }
    }

    private void deliver(UUID deliveryId) {
        Outgoing outgoing = transactions.execute(status -> load(deliveryId));
        if (!outgoing.endpoint().isEnabled()) {
            transactions.executeWithoutResult(status -> finish(deliveryId, null));
            return;
        }
        long sentAt = clock.instant().getEpochSecond();
        Map<String, String> headers = Map.of(
                "GenzPay-Event-Id", outgoing.event().getId().toString(),
                "GenzPay-Event-Type", outgoing.event().getType().wireName(),
                "GenzPay-Delivery-Id", deliveryId.toString(),
                WebhookSigner.SIGNATURE_HEADER,
                WebhookSigner.signatureHeader(outgoing.endpoint().getSecret(), sentAt, outgoing.event().getPayload()));
        AttemptResult result = sender.send(outgoing.endpoint().getUrl(), headers, outgoing.event().getPayload());
        transactions.executeWithoutResult(status -> finish(deliveryId, result));
    }

    private Outgoing load(UUID deliveryId) {
        WebhookDelivery delivery = deliveries.findById(deliveryId).orElseThrow();
        return new Outgoing(endpoints.findById(delivery.getEndpointId()).orElseThrow(),
                events.findById(delivery.getEventId()).orElseThrow());
    }

    private void finish(UUID deliveryId, AttemptResult result) {
        WebhookDelivery delivery = deliveries.findByIdForUpdate(deliveryId).orElseThrow();
        if (!delivery.getStatus().isWaiting()) {
            return;
        }
        if (result == null) {
            delivery.abandon("Endpoint is turned off");
        } else {
            int failedAttempts = delivery.getAttempts() + 1;
            attempts.save(delivery.recordAttempt(result, clock.instant(),
                    result.succeeded() ? Optional.empty() : properties.retryDelayAfter(failedAttempts)));
        }
        deliveries.save(delivery);
    }

    private record Outgoing(WebhookEndpoint endpoint, WebhookEventRecord event) {
    }
}
