package com.genzpay.merchant.api;

import com.genzpay.merchant.domain.Merchant;
import com.genzpay.merchant.domain.MerchantStatus;
import com.genzpay.merchant.domain.PaymentAddress;
import java.time.Instant;
import java.util.UUID;

public record MerchantProfileResponse(
        UUID id,
        String name,
        MerchantStatus status,
        String statusReason,
        String handle,
        String paymentAddress,
        String qrPayload,
        Instant kycSubmittedAt,
        Instant activatedAt,
        Instant createdAt,
        KycResponse kyc) {

    public static MerchantProfileResponse of(Merchant merchant, KycResponse kyc) {
        return new MerchantProfileResponse(merchant.getId(), merchant.getName(), merchant.getStatus(),
                merchant.getStatusReason(), merchant.getHandle(), PaymentAddress.of(merchant.getHandle()),
                PaymentAddress.qrPayload(merchant.getHandle(), merchant.getName()), merchant.getKycSubmittedAt(),
                merchant.getActivatedAt(), merchant.getCreatedAt(), kyc);
    }
}
