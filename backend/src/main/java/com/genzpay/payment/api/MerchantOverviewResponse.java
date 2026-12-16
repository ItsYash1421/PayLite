package com.genzpay.payment.api;

import java.time.LocalDate;
import java.util.List;

public record MerchantOverviewResponse(
        String timezone,
        LocalDate from,
        LocalDate to,
        long volumePaise,
        long capturedCount,
        long failedCount,
        Double successRate,
        long refundedPaise,
        long feesPaise,
        long netPaise,
        List<DailyVolumeResponse> daily) {
}
