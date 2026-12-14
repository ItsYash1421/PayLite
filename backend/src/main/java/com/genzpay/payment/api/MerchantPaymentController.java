package com.genzpay.payment.api;

import com.genzpay.common.pagination.PageRequests;
import com.genzpay.common.pagination.PageResponse;
import com.genzpay.common.security.AuthenticatedUser;
import com.genzpay.payment.domain.PaymentStatus;
import com.genzpay.payment.service.PaymentQueryService;
import com.genzpay.payment.service.RefundService;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/merchant/payments")
@PreAuthorize("hasAnyRole('MERCHANT_ADMIN', 'MERCHANT_VIEWER')")
public class MerchantPaymentController {

    private final PaymentQueryService queryService;
    private final RefundService refundService;

    public MerchantPaymentController(PaymentQueryService queryService, RefundService refundService) {
        this.queryService = queryService;
        this.refundService = refundService;
    }

    @GetMapping
    public PageResponse<PaymentResponse> list(@AuthenticationPrincipal AuthenticatedUser user,
            @RequestParam(required = false) PaymentStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "" + PageRequests.DEFAULT_SIZE) int size) {
        return queryService.merchantPayments(user.merchantId(), status, PageRequests.newestFirst(page, size));
    }

    @GetMapping("/{paymentId}")
    public PaymentDetailResponse get(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID paymentId) {
        return queryService.merchantPayment(user.merchantId(), paymentId);
    }

    @PostMapping("/{paymentId}/refunds")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('MERCHANT_ADMIN')")
    public RefundResponse refund(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID paymentId,
            @Valid @RequestBody RefundRequest request) {
        return refundService.refund(user, paymentId, request);
    }
}
