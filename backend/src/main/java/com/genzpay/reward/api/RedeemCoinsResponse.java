package com.genzpay.reward.api;

import java.util.UUID;

public record RedeemCoinsResponse(
        UUID redemptionId,
        int coinsRedeemed,
        long amountPaise,
        String amountDisplay,
        long coinsLeft) {
}
