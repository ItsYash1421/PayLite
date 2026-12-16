package com.genzpay.auth.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Duration;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "payment_pins")
public class PaymentPin {

    @Id
    @Column(name = "user_id")
    private UUID userId;

    @Column(name = "pin_hash", nullable = false, length = 100)
    private String pinHash;

    @Column(name = "failed_attempts", nullable = false)
    private int failedAttempts;

    @Column(name = "locked_until")
    private Instant lockedUntil;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected PaymentPin() {
    }

    private PaymentPin(UUID userId, String pinHash, Instant now) {
        this.userId = userId;
        this.pinHash = pinHash;
        this.updatedAt = now;
    }

    public static PaymentPin create(UUID userId, String pinHash, Instant now) {
        return new PaymentPin(userId, pinHash, now);
    }

    public boolean isLockedAt(Instant now) {
        return lockedUntil != null && now.isBefore(lockedUntil);
    }

    public int recordFailure(int maxAttempts, Duration lockFor, Instant now) {
        if (lockedUntil != null && !now.isBefore(lockedUntil)) {
            failedAttempts = 0;
            lockedUntil = null;
        }
        failedAttempts++;
        updatedAt = now;
        if (failedAttempts >= maxAttempts) {
            lockedUntil = now.plus(lockFor);
            return 0;
        }
        return maxAttempts - failedAttempts;
    }

    public void recordSuccess(Instant now) {
        if (failedAttempts > 0 || lockedUntil != null) {
            failedAttempts = 0;
            lockedUntil = null;
            updatedAt = now;
        }
    }

    public void replaceHash(String newHash, Instant now) {
        pinHash = newHash;
        failedAttempts = 0;
        lockedUntil = null;
        updatedAt = now;
    }

    public int attemptsLeft(int maxAttempts, Instant now) {
        if (lockedUntil != null && !now.isBefore(lockedUntil)) {
            return maxAttempts;
        }
        return Math.max(0, maxAttempts - failedAttempts);
    }

    public UUID getUserId() {
        return userId;
    }

    public String getPinHash() {
        return pinHash;
    }

    public Instant getLockedUntil() {
        return lockedUntil;
    }
}
