package com.genzpay.reward.service;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Positive;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

@Validated
@ConfigurationProperties("genzpay.rewards")
public record RewardProperties(
        @Positive long coinValuePaise,
        @Positive int minRedeemCoins,
        @Positive long minPaymentPaise,
        @Positive int baseCoinsMin,
        @Positive int baseCoinsMax,
        @Positive long paisePerBonusCoin,
        @Min(1) int maxCoinsPerCard) {
}
