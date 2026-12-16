package com.genzpay.payout.api;

import com.genzpay.payout.domain.Payout;
import com.genzpay.payout.domain.PayoutStatus;
import java.time.Instant;
import java.util.UUID;

public record AdminPayoutResponse(
        UUID id,
        UUID merchantId,
        String merchantName,
        long amountPaise,
        PayoutStatus status,
        String accountLast4,
        String utr,
        Instant createdAt,
        Instant paidAt) {

    public static AdminPayoutResponse from(Payout payout, String merchantName) {
        return new AdminPayoutResponse(payout.getId(), payout.getMerchantId(), merchantName,
                payout.amount().paise(), payout.getStatus(), payout.getAccountLast4(), payout.getUtr(),
                payout.getCreatedAt(), payout.getPaidAt());
    }
}
