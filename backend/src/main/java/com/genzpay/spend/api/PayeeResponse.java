package com.genzpay.spend.api;

import java.time.Instant;
import java.util.UUID;

public record PayeeResponse(
        UUID merchantId,
        String name,
        String handle,
        long timesPaid,
        long lastAmountPaise,
        Instant lastPaidAt) {
}
