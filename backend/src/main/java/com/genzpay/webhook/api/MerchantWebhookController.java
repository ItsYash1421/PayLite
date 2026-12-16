package com.genzpay.webhook.api;

import com.genzpay.common.pagination.PageRequests;
import com.genzpay.common.pagination.PageResponse;
import com.genzpay.common.security.AuthenticatedUser;
import com.genzpay.webhook.domain.DeliveryStatus;
import com.genzpay.webhook.service.WebhookDeliveryService;
import com.genzpay.webhook.service.WebhookEndpointService;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/merchant/webhooks")
@PreAuthorize("hasAnyRole('MERCHANT_ADMIN', 'MERCHANT_VIEWER')")
public class MerchantWebhookController {

    private final WebhookEndpointService endpoints;
    private final WebhookDeliveryService deliveries;

    public MerchantWebhookController(WebhookEndpointService endpoints, WebhookDeliveryService deliveries) {
        this.endpoints = endpoints;
        this.deliveries = deliveries;
    }

    @GetMapping("/endpoints")
    public List<WebhookEndpointResponse> endpoints(@AuthenticationPrincipal AuthenticatedUser user) {
        return endpoints.list(user.merchantId());
    }

    @PostMapping("/endpoints")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('MERCHANT_ADMIN')")
    public WebhookSecretResponse create(@AuthenticationPrincipal AuthenticatedUser user,
            @Valid @RequestBody WebhookEndpointRequest request) {
        return endpoints.create(user.merchantId(), request);
    }

    @PutMapping("/endpoints/{endpointId}")
    @PreAuthorize("hasRole('MERCHANT_ADMIN')")
    public WebhookEndpointResponse update(@AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID endpointId, @Valid @RequestBody WebhookEndpointRequest request) {
        return endpoints.update(user.merchantId(), endpointId, request);
    }

    @PostMapping("/endpoints/{endpointId}/secret")
    @PreAuthorize("hasRole('MERCHANT_ADMIN')")
    public WebhookSecretResponse rollSecret(@AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID endpointId) {
        return endpoints.rollSecret(user.merchantId(), endpointId);
    }

    @PostMapping("/endpoints/{endpointId}/test")
    @ResponseStatus(HttpStatus.ACCEPTED)
    @PreAuthorize("hasRole('MERCHANT_ADMIN')")
    public WebhookDeliveryResponse sendTest(@AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID endpointId) {
        return endpoints.sendTest(user.merchantId(), endpointId);
    }

    @GetMapping("/deliveries")
    public PageResponse<WebhookDeliveryResponse> deliveries(@AuthenticationPrincipal AuthenticatedUser user,
            @RequestParam(required = false) DeliveryStatus status,
            @RequestParam(required = false) UUID endpointId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "" + PageRequests.DEFAULT_SIZE) int size) {
        return deliveries.search(user.merchantId(), status, endpointId, PageRequests.newestFirst(page, size));
    }

    @GetMapping("/deliveries/{deliveryId}")
    public WebhookDeliveryDetailResponse delivery(@AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID deliveryId) {
        return deliveries.detail(user.merchantId(), deliveryId);
    }

    @PostMapping("/deliveries/{deliveryId}/retry")
    @PreAuthorize("hasRole('MERCHANT_ADMIN')")
    public WebhookDeliveryResponse retry(@AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID deliveryId) {
        return deliveries.retry(user.merchantId(), deliveryId);
    }
}
