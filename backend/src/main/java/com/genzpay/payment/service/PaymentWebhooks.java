package com.genzpay.payment.service;

import com.genzpay.common.events.WebhookEvent;
import com.genzpay.common.events.WebhookEventType;
import com.genzpay.payment.domain.Payment;
import com.genzpay.payment.domain.PaymentStatus;
import com.genzpay.payment.domain.Refund;
import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Component;

@Component
public class PaymentWebhooks {

    private final ApplicationEventPublisher events;

    public PaymentWebhooks(ApplicationEventPublisher events) {
        this.events = events;
    }

    public void paymentSettled(Payment payment) {
        WebhookEventType type = payment.getStatus() == PaymentStatus.SUCCEEDED
                ? WebhookEventType.PAYMENT_SUCCEEDED
                : WebhookEventType.PAYMENT_FAILED;
        events.publishEvent(new WebhookEvent(payment.getMerchantId(), type, paymentData(payment)));
    }

    public void refundCreated(Refund refund, Payment payment) {
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("refundId", refund.getId());
        data.put("paymentId", payment.getId());
        data.put("amountPaise", refund.amount().paise());
        data.put("feeReversedPaise", refund.feeReversed().paise());
        data.put("reason", refund.getReason());
        data.put("createdAt", refund.getCreatedAt());
        data.put("payment", paymentData(payment));
        events.publishEvent(new WebhookEvent(payment.getMerchantId(), WebhookEventType.REFUND_CREATED, data));
    }

    private static Map<String, Object> paymentData(Payment payment) {
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("paymentId", payment.getId());
        data.put("status", payment.getStatus());
        data.put("amountPaise", payment.amount().paise());
        data.put("feePaise", payment.fee().paise());
        data.put("refundedPaise", payment.refunded().paise());
        data.put("currency", payment.getCurrency());
        data.put("description", payment.getDescription());
        data.put("failureCode", payment.getFailureCode());
        data.put("failureMessage", payment.getFailureMessage());
        data.put("createdAt", payment.getCreatedAt());
        return data;
    }
}
