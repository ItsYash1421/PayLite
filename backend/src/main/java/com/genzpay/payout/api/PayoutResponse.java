package com.genzpay.payout.api;

import com.genzpay.merchant.domain.IfscBanks;
import com.genzpay.payout.domain.Payout;
import com.genzpay.payout.domain.PayoutStatus;
import java.time.Instant;
import java.util.UUID;

public record PayoutResponse(
        UUID id,
        long amountPaise,
        PayoutStatus status,
        String accountLast4,
        String ifsc,
        String bankName,
        String utr,
        Instant createdAt,
        Instant paidAt) {

    public static PayoutResponse from(Payout payout) {
        return new PayoutResponse(payout.getId(), payout.amount().paise(), payout.getStatus(),
                payout.getAccountLast4(), payout.getIfsc(), IfscBanks.nameFor(payout.getIfsc()).orElse(null),
                payout.getUtr(), payout.getCreatedAt(), payout.getPaidAt());
    }
}
