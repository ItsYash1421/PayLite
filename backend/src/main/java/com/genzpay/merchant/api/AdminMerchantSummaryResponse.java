package com.genzpay.merchant.api;

import com.genzpay.merchant.domain.BusinessType;
import com.genzpay.merchant.domain.MerchantStatus;
import java.time.Instant;
import java.util.UUID;

public record AdminMerchantSummaryResponse(
        UUID id,
        String name,
        MerchantStatus status,
        String ownerName,
        String ownerEmail,
        BusinessType businessType,
        String city,
        Instant kycSubmittedAt,
        Instant createdAt) {
}
