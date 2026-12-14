package com.genzpay.payment.gateway;

import com.genzpay.common.money.Money;

public record GatewayPayment(String id, String orderId, long amountPaise, String status) {

    public static final String AUTHORIZED = "authorized";
    public static final String CAPTURED = "captured";

    public boolean isCaptured() {
        return CAPTURED.equals(status);
    }

    public boolean isAuthorized() {
        return AUTHORIZED.equals(status);
    }

    public boolean belongsTo(String expectedOrderId) {
        return orderId == null || orderId.equals(expectedOrderId);
    }

    public Money amount() {
        return Money.ofPaise(amountPaise);
    }
}
