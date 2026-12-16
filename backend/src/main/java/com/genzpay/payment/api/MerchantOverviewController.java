package com.genzpay.payment.api;

import com.genzpay.common.security.AuthenticatedUser;
import com.genzpay.payment.service.MerchantOverviewService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/merchant/overview")
@PreAuthorize("hasAnyRole('MERCHANT_ADMIN', 'MERCHANT_VIEWER')")
public class MerchantOverviewController {

    private final MerchantOverviewService overviewService;

    public MerchantOverviewController(MerchantOverviewService overviewService) {
        this.overviewService = overviewService;
    }

    @GetMapping
    public MerchantOverviewResponse overview(@AuthenticationPrincipal AuthenticatedUser user,
            @RequestParam(defaultValue = "14") int days) {
        return overviewService.overview(user.merchantId(), days);
    }
}
