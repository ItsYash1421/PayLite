package com.genzpay.payment.api;

public record CheckoutResponse(String provider, String keyId, String orderId, long amountPaise, String currency) {
}
