package com.genzpay.reconciliation.api;

import com.genzpay.common.pagination.PageRequests;
import com.genzpay.common.pagination.PageResponse;
import com.genzpay.common.security.AuthenticatedUser;
import com.genzpay.reconciliation.domain.RunTrigger;
import com.genzpay.reconciliation.service.ReconciliationService;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/admin/reconciliation")
@PreAuthorize("hasRole('PLATFORM_ADMIN')")
public class AdminReconciliationController {

    private final ReconciliationService service;

    public AdminReconciliationController(ReconciliationService service) {
        this.service = service;
    }

    @GetMapping("/summary")
    public ReconciliationSummaryResponse summary() {
        return service.summary();
    }

    @GetMapping("/runs")
    public PageResponse<ReconciliationRunResponse> runs(@RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "" + PageRequests.DEFAULT_SIZE) int size) {
        return service.runs(page, size);
    }

    @PostMapping("/runs")
    @ResponseStatus(HttpStatus.CREATED)
    public RunDetailResponse run(@AuthenticationPrincipal AuthenticatedUser admin, @RequestBody RunRequest request) {
        return service.run(request.day() == null ? service.yesterday() : request.day(), RunTrigger.MANUAL,
                admin.userId());
    }

    @GetMapping("/runs/{runId}")
    public RunDetailResponse run(@PathVariable UUID runId) {
        return service.detail(runId);
    }

    @PostMapping("/mismatches/{mismatchId}/resolve")
    public MismatchResponse resolve(@AuthenticationPrincipal AuthenticatedUser admin, @PathVariable UUID mismatchId,
            @Valid @RequestBody ResolveMismatchRequest request) {
        return service.resolve(mismatchId, admin.userId(), request.note());
    }
}
