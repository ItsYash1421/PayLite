package com.genzpay.reconciliation.api;

public record ReconciliationSummaryResponse(long openMismatches, ReconciliationRunResponse lastRun) {
}
