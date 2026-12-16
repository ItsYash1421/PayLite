package com.genzpay.reconciliation.api;

import com.genzpay.reconciliation.domain.MismatchKind;
import com.genzpay.reconciliation.domain.ReconciliationMismatch;
import com.genzpay.reconciliation.domain.ReferenceType;
import java.time.Instant;
import java.util.UUID;

public record MismatchResponse(
        UUID id,
        UUID runId,
        MismatchKind kind,
        ReferenceType referenceType,
        UUID referenceId,
        String reference,
        Long expectedPaise,
        Long actualPaise,
        String detail,
        Instant createdAt,
        Instant resolvedAt,
        String resolvedBy,
        String resolutionNote) {

    public static MismatchResponse from(ReconciliationMismatch mismatch, String resolvedByName) {
        return new MismatchResponse(mismatch.getId(), mismatch.getRunId(), mismatch.getKind(),
                mismatch.getReferenceType(), mismatch.getReferenceId(), mismatch.getReference(),
                mismatch.getExpectedPaise(), mismatch.getActualPaise(), mismatch.getDetail(), mismatch.getCreatedAt(),
                mismatch.getResolvedAt(), resolvedByName, mismatch.getResolutionNote());
    }
}
