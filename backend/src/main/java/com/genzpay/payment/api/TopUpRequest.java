package com.genzpay.payment.api;

import jakarta.validation.constraints.Positive;

public record TopUpRequest(@Positive long amountPaise) {
}
