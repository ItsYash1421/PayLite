package com.genzpay.payment.domain;

import com.genzpay.common.money.Money;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.Immutable;

@Entity
@Immutable
@Table(name = "refunds")
public class Refund {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "payment_id", nullable = false)
    private UUID paymentId;

    @Column(name = "amount_paise", nullable = false)
    private long amountPaise;

    @Column(name = "fee_paise", nullable = false)
    private long feePaise;

    @Column(length = 255)
    private String reason;

    @Column(name = "created_by_user_id", nullable = false)
    private UUID createdByUserId;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected Refund() {
    }

    public Refund(UUID paymentId, Money amount, Money feeReversed, String reason, UUID createdByUserId) {
        this.paymentId = paymentId;
        this.amountPaise = amount.paise();
        this.feePaise = feeReversed.paise();
        this.reason = reason;
        this.createdByUserId = createdByUserId;
    }

    public UUID getId() {
        return id;
    }

    public UUID getPaymentId() {
        return paymentId;
    }

    public Money amount() {
        return Money.ofPaise(amountPaise);
    }

    public Money feeReversed() {
        return Money.ofPaise(feePaise);
    }

    public String getReason() {
        return reason;
    }

    public UUID getCreatedByUserId() {
        return createdByUserId;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
