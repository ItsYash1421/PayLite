package com.genzpay.reward.domain;

import com.genzpay.common.money.Money;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "coin_redemptions")
public class CoinRedemption {

    @Id
    private UUID id;

    @Column(name = "user_id", nullable = false, updatable = false)
    private UUID userId;

    @Column(nullable = false, updatable = false)
    private int coins;

    @Column(name = "amount_paise", nullable = false, updatable = false)
    private long amountPaise;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected CoinRedemption() {
    }

    public static CoinRedemption of(UUID userId, int coins, Money amount, Instant now) {
        CoinRedemption redemption = new CoinRedemption();
        redemption.id = UUID.randomUUID();
        redemption.userId = userId;
        redemption.coins = coins;
        redemption.amountPaise = amount.paise();
        redemption.createdAt = now;
        return redemption;
    }

    public UUID getId() {
        return id;
    }

    public int getCoins() {
        return coins;
    }

    public Money amount() {
        return Money.ofPaise(amountPaise);
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
