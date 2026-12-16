package com.genzpay.merchant.api;

import com.genzpay.merchant.domain.MerchantStatus;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record AdminMerchantDetailResponse(
        UUID id,
        String name,
        MerchantStatus status,
        String statusReason,
        String handle,
        String paymentAddress,
        String ownerName,
        String ownerEmail,
        long balancePaise,
        Instant createdAt,
        Instant kycSubmittedAt,
        Instant activatedAt,
        KycResponse kyc,
        List<KycCheckResponse> checks,
        List<MerchantEventResponse> history) {
}
