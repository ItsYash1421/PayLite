package com.genzpay.admin.api;

import com.genzpay.merchant.domain.MerchantStatus;
import java.time.Instant;
import java.util.Map;

public record AdminOverviewResponse(
        Map<MerchantStatus, Long> merchantsByStatus,
        Instant oldestUnderReviewAt,
        long platformFeesPaise,
        long gatewayFundsPaise,
        long payoutsInFlightPaise,
        long payoutsInFlightCount) {
}
