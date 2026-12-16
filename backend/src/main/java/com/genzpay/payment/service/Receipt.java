package com.genzpay.payment.service;

import com.genzpay.payment.api.PaymentDetailResponse;
import java.time.Instant;
import java.time.ZoneId;

public record Receipt(String holderName, String holderEmail, PaymentDetailResponse detail, Instant generatedAt,
        ZoneId zone) {

    public String fileName() {
        return "genzpay-receipt-" + detail.payment().id().toString().substring(0, 8) + ".pdf";
    }
}
