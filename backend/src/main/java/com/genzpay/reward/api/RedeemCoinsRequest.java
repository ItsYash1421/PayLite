package com.genzpay.reward.api;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record RedeemCoinsRequest(@NotNull @Positive @Max(1_000_000) Integer coins) {
}
