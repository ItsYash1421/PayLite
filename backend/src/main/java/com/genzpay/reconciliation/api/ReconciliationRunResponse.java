package com.genzpay.reconciliation.api;

import com.genzpay.reconciliation.domain.CheckCounts;
import com.genzpay.reconciliation.domain.ReconciliationRun;
import com.genzpay.reconciliation.domain.RunStatus;
import com.genzpay.reconciliation.domain.RunTrigger;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

public record ReconciliationRunResponse(
        UUID id,
        LocalDate day,
        RunStatus status,
        RunTrigger trigger,
        Instant startedAt,
        Instant finishedAt,
        CheckCounts checked,
        int mismatchCount,
        long openMismatches,
        String error) {

    public static ReconciliationRunResponse from(ReconciliationRun run, long openMismatches) {
        return new ReconciliationRunResponse(run.getId(), run.getDay(), run.getStatus(), run.getTrigger(),
                run.getStartedAt(), run.getFinishedAt(), run.counts(), run.getMismatchCount(), openMismatches,
                run.getError());
    }
}
