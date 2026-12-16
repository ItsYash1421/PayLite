package com.genzpay.spend.api;

import com.genzpay.spend.domain.SpendPeriod;
import java.time.LocalDate;
import java.util.List;

public record SpendsResponse(
        SpendPeriod period,
        String bucketUnit,
        String timezone,
        LocalDate from,
        LocalDate to,
        long totalPaise,
        String totalDisplay,
        long paymentCount,
        long previousTotalPaise,
        List<SpendBucketResponse> buckets,
        List<SpendCategoryResponse> categories,
        List<SpendShopResponse> topShops) {
}
