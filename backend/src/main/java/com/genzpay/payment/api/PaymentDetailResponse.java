package com.genzpay.payment.api;

import java.util.List;

public record PaymentDetailResponse(PaymentResponse payment, List<PaymentEventResponse> timeline,
        List<RefundResponse> refunds) {
}
