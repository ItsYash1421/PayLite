package com.genzpay.common.events;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonValue;
import com.genzpay.common.error.ApiException;
import com.genzpay.common.error.ErrorCode;
import java.util.Arrays;
import java.util.List;

public enum WebhookEventType {
    PAYMENT_SUCCEEDED("payment.succeeded"),
    PAYMENT_FAILED("payment.failed"),
    REFUND_CREATED("refund.created"),
    PAYOUT_CREATED("payout.created"),
    PAYOUT_PAID("payout.paid"),
    TEST("webhook.test");

    private final String wireName;

    WebhookEventType(String wireName) {
        this.wireName = wireName;
    }

    @JsonValue
    public String wireName() {
        return wireName;
    }

    public boolean isSubscribable() {
        return this != TEST;
    }

    public static List<WebhookEventType> subscribable() {
        return Arrays.stream(values()).filter(WebhookEventType::isSubscribable).toList();
    }

    @JsonCreator
    public static WebhookEventType fromWireName(String wireName) {
        return Arrays.stream(values())
                .filter(type -> type.wireName.equals(wireName))
                .findFirst()
                .orElseThrow(() -> new ApiException(ErrorCode.VALIDATION_FAILED, "Unknown event type " + wireName));
    }
}
