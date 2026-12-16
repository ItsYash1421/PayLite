package com.genzpay.reward.service;

import com.genzpay.common.money.Money;
import java.util.UUID;
import org.springframework.stereotype.Component;

@Component
public class RewardPolicy {

    private final RewardProperties properties;

    public RewardPolicy(RewardProperties properties) {
        this.properties = properties;
    }

    public boolean earnsCard(Money paymentAmount) {
        return paymentAmount.paise() >= properties.minPaymentPaise();
    }

    public int coinsFor(UUID paymentId, Money paymentAmount) {
        int spread = properties.baseCoinsMax() - properties.baseCoinsMin() + 1;
        long base = properties.baseCoinsMin() + Math.floorMod(paymentId.getLeastSignificantBits(), spread);
        long bonus = paymentAmount.paise() / properties.paisePerBonusCoin();
        return (int) Math.min(base + bonus, properties.maxCoinsPerCard());
    }

    public Money valueOf(long coins) {
        return Money.ofPaise(Math.multiplyExact(coins, properties.coinValuePaise()));
    }

    public int minRedeemCoins() {
        return properties.minRedeemCoins();
    }

    public long coinValuePaise() {
        return properties.coinValuePaise();
    }
}
