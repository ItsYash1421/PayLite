package com.genzpay.webhook.service;

import com.genzpay.common.error.ApiException;
import com.genzpay.common.error.ErrorCode;
import com.genzpay.common.pagination.PageResponse;
import com.genzpay.webhook.api.WebhookAttemptResponse;
import com.genzpay.webhook.api.WebhookDeliveryDetailResponse;
import com.genzpay.webhook.api.WebhookDeliveryResponse;
import com.genzpay.webhook.domain.DeliveryStatus;
import com.genzpay.webhook.domain.WebhookDelivery;
import com.genzpay.webhook.domain.WebhookEndpoint;
import com.genzpay.webhook.repository.WebhookAttemptRepository;
import com.genzpay.webhook.repository.WebhookDeliveryRepository;
import com.genzpay.webhook.repository.WebhookEndpointRepository;
import com.genzpay.webhook.repository.WebhookEventRecordRepository;
import java.time.Clock;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class WebhookDeliveryService {

    private final WebhookDeliveryRepository deliveries;
    private final WebhookEndpointRepository endpoints;
    private final WebhookEventRecordRepository events;
    private final WebhookAttemptRepository attempts;
    private final Clock clock;

    public WebhookDeliveryService(WebhookDeliveryRepository deliveries, WebhookEndpointRepository endpoints,
            WebhookEventRecordRepository events, WebhookAttemptRepository attempts, Clock clock) {
        this.deliveries = deliveries;
        this.endpoints = endpoints;
        this.events = events;
        this.attempts = attempts;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public PageResponse<WebhookDeliveryResponse> search(UUID merchantId, DeliveryStatus status, UUID endpointId,
            Pageable pageable) {
        Map<UUID, String> urls = urlsOf(merchantId);
        return PageResponse.of(deliveries.search(merchantId, status, endpointId, pageable),
                delivery -> WebhookDeliveryResponse.from(delivery, urls.get(delivery.getEndpointId())));
    }

    @Transactional(readOnly = true)
    public WebhookDeliveryDetailResponse detail(UUID merchantId, UUID deliveryId) {
        WebhookDelivery delivery = find(merchantId, deliveryId);
        return new WebhookDeliveryDetailResponse(
                WebhookDeliveryResponse.from(delivery, urlsOf(merchantId).get(delivery.getEndpointId())),
                events.findById(delivery.getEventId()).orElseThrow().getPayload(),
                attempts.findByDeliveryIdOrderByAttemptDesc(deliveryId).stream()
                        .map(WebhookAttemptResponse::from)
                        .toList());
    }

    @Transactional
    public WebhookDeliveryResponse retry(UUID merchantId, UUID deliveryId) {
        find(merchantId, deliveryId);
        WebhookDelivery delivery = deliveries.findByIdForUpdate(deliveryId).orElseThrow();
        delivery.retryNow(clock.instant());
        return WebhookDeliveryResponse.from(delivery, urlsOf(merchantId).get(delivery.getEndpointId()));
    }

    private WebhookDelivery find(UUID merchantId, UUID deliveryId) {
        return deliveries.findByIdAndMerchantId(deliveryId, merchantId)
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "Webhook delivery not found"));
    }

    private Map<UUID, String> urlsOf(UUID merchantId) {
        return endpoints.findByMerchantIdOrderByCreatedAt(merchantId).stream()
                .collect(Collectors.toMap(WebhookEndpoint::getId, WebhookEndpoint::getUrl));
    }
}
