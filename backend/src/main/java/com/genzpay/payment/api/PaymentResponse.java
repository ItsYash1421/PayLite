package com.genzpay.payment.api;

import com.genzpay.payment.domain.Payment;
import com.genzpay.payment.domain.PaymentKind;
import com.genzpay.payment.domain.PaymentStatus;
import java.time.Instant;
import java.util.UUID;

public record PaymentResponse(
        UUID id,
        PaymentKind kind,
        PaymentStatus status,
        long amountPaise,
        String amountDisplay,
        long feePaise,
        long feeRefundedPaise,
        long refundedPaise,
        long refundablePaise,
        String currency,
        UUID merchantId,
        String description,
        String gateway,
        String gatewayOrderId,
        String gatewayPaymentId,
        String failureCode,
        String failureMessage,
        Instant createdAt,
        Instant updatedAt,
        String merchantName,
        UUID rewardCardId) {

    public static PaymentResponse from(Payment payment) {
        return from(payment, null);
    }

    public static PaymentResponse from(Payment payment, String merchantName) {
        return new PaymentResponse(
                payment.getId(),
                payment.getKind(),
                payment.getStatus(),
                payment.amount().paise(),
                payment.amount().display(),
                payment.fee().paise(),
                payment.feeRefunded().paise(),
                payment.refunded().paise(),
                payment.refundable().paise(),
                payment.getCurrency(),
                payment.getMerchantId(),
                payment.getDescription(),
                payment.getGateway(),
                payment.getGatewayOrderId(),
                payment.getGatewayPaymentId(),
                payment.getFailureCode(),
                payment.getFailureMessage(),
                payment.getCreatedAt(),
                payment.getUpdatedAt(),
                merchantName,
                null);
    }

    public PaymentResponse withRewardCard(UUID cardId) {
        return new PaymentResponse(id, kind, status, amountPaise, amountDisplay, feePaise, feeRefundedPaise,
                refundedPaise, refundablePaise, currency, merchantId, description, gateway, gatewayOrderId,
                gatewayPaymentId, failureCode, failureMessage, createdAt, updatedAt, merchantName, cardId);
    }
}
