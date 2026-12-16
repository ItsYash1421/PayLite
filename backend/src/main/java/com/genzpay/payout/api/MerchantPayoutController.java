package com.genzpay.payout.api;

import com.genzpay.common.pagination.PageRequests;
import com.genzpay.common.pagination.PageResponse;
import com.genzpay.common.security.AuthenticatedUser;
import com.genzpay.payout.service.PayoutService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/merchant/payouts")
@PreAuthorize("hasAnyRole('MERCHANT_ADMIN', 'MERCHANT_VIEWER')")
public class MerchantPayoutController {

    private final PayoutService payoutService;

    public MerchantPayoutController(PayoutService payoutService) {
        this.payoutService = payoutService;
    }

    @GetMapping
    public PageResponse<PayoutResponse> list(@AuthenticationPrincipal AuthenticatedUser user,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "" + PageRequests.DEFAULT_SIZE) int size) {
        return payoutService.merchantPayouts(user.merchantId(), PageRequests.newestFirst(page, size));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('MERCHANT_ADMIN')")
    public PayoutResponse request(@AuthenticationPrincipal AuthenticatedUser user,
            @Valid @RequestBody CreatePayoutRequest request) {
        return payoutService.request(user, request.amountPaise());
    }
}
