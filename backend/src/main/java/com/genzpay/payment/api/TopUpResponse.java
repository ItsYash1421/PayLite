package com.genzpay.payment.api;

public record TopUpResponse(PaymentResponse payment, CheckoutResponse checkout) {
}
