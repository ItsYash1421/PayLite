package com.genzpay.payment.live;

import com.genzpay.payment.domain.Payment;
import com.genzpay.payment.domain.PaymentStatus;
import java.time.Instant;
import java.util.UUID;

public record PaymentChanged(
        UUID paymentId,
        UUID merchantId,
        PaymentStatus status,
        long amountPaise,
        long refundedPaise,
        String description,
        Instant occurredAt) {

    public static PaymentChanged of(Payment payment, Instant occurredAt) {
        return new PaymentChanged(payment.getId(), payment.getMerchantId(), payment.getStatus(),
                payment.amount().paise(), payment.refunded().paise(), payment.getDescription(), occurredAt);
    }
}
