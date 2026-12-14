package com.genzpay.payment.api;

import com.genzpay.payment.domain.Refund;
import java.time.Instant;
import java.util.UUID;

public record RefundResponse(UUID id, UUID paymentId, long amountPaise, String amountDisplay, long feeReversedPaise,
        String reason, Instant createdAt) {

    public static RefundResponse from(Refund refund) {
        return new RefundResponse(refund.getId(), refund.getPaymentId(), refund.amount().paise(),
                refund.amount().display(), refund.feeReversed().paise(), refund.getReason(), refund.getCreatedAt());
    }
}
