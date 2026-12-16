package com.genzpay.reconciliation.service;

import com.genzpay.auth.domain.User;
import com.genzpay.auth.repository.UserRepository;
import com.genzpay.common.error.ApiException;
import com.genzpay.common.error.ErrorCode;
import com.genzpay.common.pagination.PageRequests;
import com.genzpay.common.pagination.PageResponse;
import com.genzpay.payment.service.MerchantDashboardProperties;
import com.genzpay.reconciliation.api.MismatchResponse;
import com.genzpay.reconciliation.api.ReconciliationRunResponse;
import com.genzpay.reconciliation.api.ReconciliationSummaryResponse;
import com.genzpay.reconciliation.api.RunDetailResponse;
import com.genzpay.reconciliation.domain.ReconciliationMismatch;
import com.genzpay.reconciliation.domain.ReconciliationRun;
import com.genzpay.reconciliation.domain.RunTrigger;
import com.genzpay.reconciliation.repository.ReconciliationMismatchRepository;
import com.genzpay.reconciliation.repository.ReconciliationRunRepository;
import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

@Service
public class ReconciliationService {

    private final ReconciliationRunRepository runs;
    private final ReconciliationMismatchRepository mismatches;
    private final ReconciliationChecks checks;
    private final UserRepository users;
    private final TransactionTemplate transactions;
    private final ZoneId zone;
    private final Clock clock;

    public ReconciliationService(ReconciliationRunRepository runs, ReconciliationMismatchRepository mismatches,
            ReconciliationChecks checks, UserRepository users, TransactionTemplate transactions,
            MerchantDashboardProperties dashboard, Clock clock) {
        this.runs = runs;
        this.mismatches = mismatches;
        this.checks = checks;
        this.users = users;
        this.transactions = transactions;
        this.zone = dashboard.timezone();
        this.clock = clock;
    }

    public LocalDate yesterday() {
        return LocalDate.now(clock.withZone(zone)).minusDays(1);
    }

    public RunDetailResponse run(LocalDate day, RunTrigger trigger, UUID startedBy) {
        if (day.isAfter(LocalDate.now(clock.withZone(zone)))) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "Pick today or an earlier day");
        }
        UUID runId = start(day, trigger, startedBy);
        try {
            ReconciliationChecks.Result result = checks.check(day);
            transactions.executeWithoutResult(status -> {
                result.findings().forEach(finding ->
                        mismatches.save(new ReconciliationMismatch(runId, finding, clock.instant())));
                ReconciliationRun run = runs.findById(runId).orElseThrow();
                run.complete(result.counts(), result.findings().size(), clock.instant());
            });
        } catch (RuntimeException ex) {
            transactions.executeWithoutResult(status ->
                    runs.findById(runId).orElseThrow().fail(ex.getMessage(), clock.instant()));
        }
        return detail(runId);
    }

    private UUID start(LocalDate day, RunTrigger trigger, UUID startedBy) {
        try {
            return transactions.execute(status ->
                    runs.saveAndFlush(new ReconciliationRun(day, trigger, startedBy, clock.instant())).getId());
        } catch (DataIntegrityViolationException ex) {
            throw new ApiException(ErrorCode.RECONCILIATION_RUNNING);
        }
    }

    @Transactional(readOnly = true)
    public PageResponse<ReconciliationRunResponse> runs(int page, int size) {
        int safeSize = Math.min(Math.max(size, 1), PageRequests.MAX_SIZE);
        Page<ReconciliationRun> found = runs.findAll(
                PageRequest.of(Math.max(page, 0), safeSize, Sort.by(Sort.Direction.DESC, "startedAt")));
        Map<UUID, Long> open = openByRun(found.getContent().stream().map(ReconciliationRun::getId).toList());
        return PageResponse.of(found, run -> ReconciliationRunResponse.from(run, open.getOrDefault(run.getId(), 0L)));
    }

    @Transactional(readOnly = true)
    public ReconciliationSummaryResponse summary() {
        ReconciliationRunResponse last = runs(0, 1).items().stream().findFirst().orElse(null);
        return new ReconciliationSummaryResponse(mismatches.countByResolvedAtIsNull(), last);
    }

    @Transactional(readOnly = true)
    public RunDetailResponse detail(UUID runId) {
        ReconciliationRun run = runs.findById(runId)
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "Reconciliation run not found"));
        List<ReconciliationMismatch> found = mismatches.findByRunIdOrderByKindAscCreatedAtAsc(runId);
        Map<UUID, String> names = namesOf(found);
        long open = found.stream().filter(mismatch -> mismatch.getResolvedAt() == null).count();
        return new RunDetailResponse(ReconciliationRunResponse.from(run, open),
                found.stream().map(mismatch -> MismatchResponse.from(mismatch, names.get(mismatch.getResolvedBy())))
                        .toList());
    }

    @Transactional
    public MismatchResponse resolve(UUID mismatchId, UUID adminUserId, String note) {
        ReconciliationMismatch mismatch = mismatches.findByIdForUpdate(mismatchId)
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "Mismatch not found"));
        mismatch.resolve(adminUserId, note.trim(), clock.instant());
        return MismatchResponse.from(mismatch, namesOf(List.of(mismatch)).get(adminUserId));
    }

    private Map<UUID, Long> openByRun(List<UUID> runIds) {
        if (runIds.isEmpty()) {
            return Map.of();
        }
        return mismatches.countOpenByRun(runIds).stream()
                .collect(Collectors.toMap(row -> (UUID) row[0], row -> (Long) row[1]));
    }

    private Map<UUID, String> namesOf(List<ReconciliationMismatch> found) {
        List<UUID> ids = found.stream().map(ReconciliationMismatch::getResolvedBy).filter(Objects::nonNull)
                .distinct().toList();
        return users.findAllById(ids).stream().collect(Collectors.toMap(User::getId, User::getFullName));
    }
}
