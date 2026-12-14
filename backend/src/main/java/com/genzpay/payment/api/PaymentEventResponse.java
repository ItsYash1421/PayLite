package com.genzpay.payment.api;

import com.genzpay.payment.domain.PaymentEvent;
import com.genzpay.payment.domain.PaymentEventType;
import com.genzpay.payment.domain.PaymentStatus;
import java.time.Instant;

public record PaymentEventResponse(
        int sequence,
        PaymentEventType type,
        PaymentStatus fromStatus,
        PaymentStatus toStatus,
        Long amountPaise,
        String detail,
        Instant createdAt) {

    public static PaymentEventResponse from(PaymentEvent event) {
        return new PaymentEventResponse(event.getSequence(), event.getType(), event.getFromStatus(),
                event.getToStatus(), event.getAmountPaise(), event.getDetail(), event.getCreatedAt());
    }
}
