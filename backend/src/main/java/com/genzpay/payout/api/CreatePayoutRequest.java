package com.genzpay.payout.api;

import jakarta.validation.constraints.Min;

public record CreatePayoutRequest(@Min(value = 100, message = "must be at least ₹1") long amountPaise) {
}
