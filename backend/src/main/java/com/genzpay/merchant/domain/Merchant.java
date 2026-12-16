package com.genzpay.merchant.domain;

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
import java.time.Instant;
import java.util.UUID;
import org.hibernate.annotations.CreationTimestamp;

@Entity
@Table(name = "merchants")
public class Merchant {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, length = 120)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private MerchantStatus status;

    @Column(name = "status_reason")
    private String statusReason;

    @Column(length = 40)
    private String handle;

    @Column(name = "kyc_submitted_at")
    private Instant kycSubmittedAt;

    @Column(name = "activated_at")
    private Instant activatedAt;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected Merchant() {
    }

    public Merchant(String name) {
        this.name = name;
        this.status = MerchantStatus.PENDING_KYC;
    }

    public void submitKyc(Instant now) {
        moveTo(MerchantStatus.UNDER_REVIEW);
        statusReason = null;
        kycSubmittedAt = now;
    }

    public void approve(String newHandle, Instant now) {
        moveTo(MerchantStatus.ACTIVE);
        statusReason = null;
        if (handle == null) {
            handle = newHandle;
        }
        if (activatedAt == null) {
            activatedAt = now;
        }
    }

    public void reject(String reason) {
        moveTo(MerchantStatus.REJECTED);
        statusReason = reason;
    }

    public void suspend(String reason) {
        moveTo(MerchantStatus.SUSPENDED);
        statusReason = reason;
    }

    public void reinstate() {
        moveTo(MerchantStatus.ACTIVE);
        statusReason = null;
    }

    public boolean isActive() {
        return status == MerchantStatus.ACTIVE;
    }

    public boolean hasHandle() {
        return handle != null;
    }

    private void moveTo(MerchantStatus next) {
        if (!status.canMoveTo(next)) {
            throw new ApiException(ErrorCode.INVALID_MERCHANT_STATE,
                    "A merchant that is " + status + " cannot become " + next);
        }
        status = next;
    }

    public UUID getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public MerchantStatus getStatus() {
        return status;
    }

    public String getStatusReason() {
        return statusReason;
    }

    public String getHandle() {
        return handle;
    }

    public Instant getKycSubmittedAt() {
        return kycSubmittedAt;
    }

    public Instant getActivatedAt() {
        return activatedAt;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
