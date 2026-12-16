package com.genzpay.payment.api;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.util.UUID;

public record CreatePaymentRequest(
        @NotNull UUID merchantId,
        @Positive long amountPaise,
        @Size(max = 255) String description,
        @NotNull @Pattern(regexp = "\\d{4}", message = "PIN must be 4 digits") String pin) {

    @Override
    public String toString() {
        return "CreatePaymentRequest[merchantId=" + merchantId + ", amountPaise=" + amountPaise + ", pin=****]";
    }
}
