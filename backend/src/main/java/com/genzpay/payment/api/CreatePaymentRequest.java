package com.genzpay.payment.api;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.util.UUID;

public record CreatePaymentRequest(
        @NotNull UUID merchantId,
        @Positive long amountPaise,
        @Size(max = 255) String description) {
}
