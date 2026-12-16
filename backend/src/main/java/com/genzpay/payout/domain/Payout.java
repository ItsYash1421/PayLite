package com.genzpay.payout.domain;

import com.genzpay.common.error.ApiException;
import com.genzpay.common.error.ErrorCode;
import com.genzpay.common.money.Money;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;
import org.hibernate.annotations.CreationTimestamp;

@Entity
@Table(name = "payouts")
public class Payout {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "merchant_id", nullable = false)
    private UUID merchantId;

    @Column(name = "amount_paise", nullable = false)
    private long amountPaise;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private PayoutStatus status;

    @Column(name = "account_last4", nullable = false, length = 4)
    private String accountLast4;

    @Column(nullable = false, length = 11)
    private String ifsc;

    @Column(length = 30)
    private String utr;

    @Column(name = "requested_by", nullable = false)
    private UUID requestedBy;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "paid_at")
    private Instant paidAt;

    protected Payout() {
    }

    private Payout(UUID merchantId, Money amount, String accountLast4, String ifsc, UUID requestedBy) {
        if (!amount.isPositive()) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "Payout amount must be positive");
        }
        this.merchantId = merchantId;
        this.amountPaise = amount.paise();
        this.status = PayoutStatus.PROCESSING;
        this.accountLast4 = accountLast4;
        this.ifsc = ifsc;
        this.requestedBy = requestedBy;
    }

    public static Payout requested(UUID merchantId, Money amount, String accountLast4, String ifsc,
            UUID requestedBy) {
        return new Payout(merchantId, amount, accountLast4, ifsc, requestedBy);
    }

    public void markPaid(String bankReference, Instant now) {
        if (!status.canMoveTo(PayoutStatus.PAID)) {
            throw new ApiException(ErrorCode.INVALID_PAYOUT_STATE, "A " + status + " payout cannot be marked paid");
        }
        status = PayoutStatus.PAID;
        utr = bankReference;
        paidAt = now;
    }

    public Money amount() {
        return Money.ofPaise(amountPaise);
    }

    public UUID getId() {
        return id;
    }

    public UUID getMerchantId() {
        return merchantId;
    }

    public PayoutStatus getStatus() {
        return status;
    }

    public String getAccountLast4() {
        return accountLast4;
    }

    public String getIfsc() {
        return ifsc;
    }

    public String getUtr() {
        return utr;
    }

    public UUID getRequestedBy() {
        return requestedBy;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getPaidAt() {
        return paidAt;
    }
}
