package com.genzpay.reward.domain;

import com.genzpay.common.error.ApiException;
import com.genzpay.common.error.ErrorCode;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "reward_cards")
public class RewardCard {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "user_id", nullable = false, updatable = false)
    private UUID userId;

    @Column(name = "payment_id", nullable = false, updatable = false)
    private UUID paymentId;

    @Column(nullable = false, updatable = false)
    private int coins;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private RewardCardStatus status;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "revealed_at")
    private Instant revealedAt;

    @Column(name = "voided_at")
    private Instant voidedAt;

    @Version
    private long version;

    protected RewardCard() {
    }

    public static RewardCard locked(UUID userId, UUID paymentId, int coins, Instant now) {
        if (coins <= 0) {
            throw new IllegalArgumentException("A reward card needs at least one coin");
        }
        RewardCard card = new RewardCard();
        card.userId = userId;
        card.paymentId = paymentId;
        card.coins = coins;
        card.status = RewardCardStatus.LOCKED;
        card.createdAt = now;
        return card;
    }

    public boolean reveal(Instant now) {
        if (status == RewardCardStatus.REVEALED) {
            return false;
        }
        if (status != RewardCardStatus.LOCKED) {
            throw new ApiException(ErrorCode.INVALID_REWARD_STATE, "This reward card can no longer be revealed");
        }
        status = RewardCardStatus.REVEALED;
        revealedAt = now;
        return true;
    }

    public boolean voidIfLocked(Instant now) {
        if (status != RewardCardStatus.LOCKED) {
            return false;
        }
        status = RewardCardStatus.VOID;
        voidedAt = now;
        return true;
    }

    public UUID getId() {
        return id;
    }

    public UUID getUserId() {
        return userId;
    }

    public UUID getPaymentId() {
        return paymentId;
    }

    public int getCoins() {
        return coins;
    }

    public RewardCardStatus getStatus() {
        return status;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getRevealedAt() {
        return revealedAt;
    }
}
