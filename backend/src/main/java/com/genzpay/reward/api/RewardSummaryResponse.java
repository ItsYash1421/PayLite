package com.genzpay.reward.api;

public record RewardSummaryResponse(
        long coins,
        long coinsValuePaise,
        String coinsValueDisplay,
        long lockedCards,
        long coinValuePaise,
        int minRedeemCoins) {
}
