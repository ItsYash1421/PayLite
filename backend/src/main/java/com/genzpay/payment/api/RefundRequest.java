package com.genzpay.payment.api;

import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public record RefundRequest(@Positive long amountPaise, @Size(max = 255) String reason) {
}
