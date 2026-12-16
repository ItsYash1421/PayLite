package com.genzpay.reconciliation.domain;

import com.genzpay.common.error.ApiException;
import com.genzpay.common.error.ErrorCode;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "reconciliation_mismatches")
public class ReconciliationMismatch {

    @Id
    private UUID id;

    @Column(name = "run_id", nullable = false, updatable = false)
    private UUID runId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 40, updatable = false)
    private MismatchKind kind;

    @Enumerated(EnumType.STRING)
    @Column(name = "reference_type", nullable = false, length = 20, updatable = false)
    private ReferenceType referenceType;

    @Column(name = "reference_id", updatable = false)
    private UUID referenceId;

    @Column(nullable = false, length = 100, updatable = false)
    private String reference;

    @Column(name = "expected_paise", updatable = false)
    private Long expectedPaise;

    @Column(name = "actual_paise", updatable = false)
    private Long actualPaise;

    @Column(nullable = false, length = 300, updatable = false)
    private String detail;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "resolved_at")
    private Instant resolvedAt;

    @Column(name = "resolved_by")
    private UUID resolvedBy;

    @Column(name = "resolution_note", length = 300)
    private String resolutionNote;

    protected ReconciliationMismatch() {
    }

    public ReconciliationMismatch(UUID runId, Finding finding, Instant now) {
        this.id = UUID.randomUUID();
        this.runId = runId;
        this.kind = finding.kind();
        this.referenceType = finding.referenceType();
        this.referenceId = finding.referenceId();
        this.reference = finding.reference();
        this.expectedPaise = finding.expectedPaise();
        this.actualPaise = finding.actualPaise();
        this.detail = finding.detail();
        this.createdAt = now;
    }

    public void resolve(UUID adminUserId, String note, Instant now) {
        if (resolvedAt != null) {
            throw new ApiException(ErrorCode.INVALID_MISMATCH_STATE, "This mismatch is already resolved");
        }
        resolvedAt = now;
        resolvedBy = adminUserId;
        resolutionNote = note;
    }

    public UUID getId() {
        return id;
    }

    public UUID getRunId() {
        return runId;
    }

    public MismatchKind getKind() {
        return kind;
    }

    public ReferenceType getReferenceType() {
        return referenceType;
    }

    public UUID getReferenceId() {
        return referenceId;
    }

    public String getReference() {
        return reference;
    }

    public Long getExpectedPaise() {
        return expectedPaise;
    }

    public Long getActualPaise() {
        return actualPaise;
    }

    public String getDetail() {
        return detail;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getResolvedAt() {
        return resolvedAt;
    }

    public UUID getResolvedBy() {
        return resolvedBy;
    }

    public String getResolutionNote() {
        return resolutionNote;
    }
}
