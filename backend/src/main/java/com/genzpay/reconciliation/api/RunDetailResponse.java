package com.genzpay.reconciliation.api;

import java.util.List;

public record RunDetailResponse(ReconciliationRunResponse run, List<MismatchResponse> mismatches) {
}
