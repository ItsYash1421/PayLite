package com.genzpay.reconciliation.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "reconciliation_runs")
public class ReconciliationRun {

    @Id
    private UUID id;

    @Column(nullable = false, updatable = false)
    private LocalDate day;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private RunStatus status;

    @Enumerated(EnumType.STRING)
    @Column(name = "trigger_source", nullable = false, length = 20, updatable = false)
    private RunTrigger trigger;

    @Column(name = "started_by", updatable = false)
    private UUID startedBy;

    @Column(name = "started_at", nullable = false, updatable = false)
    private Instant startedAt;

    @Column(name = "finished_at")
    private Instant finishedAt;

    @Column(name = "payments_checked", nullable = false)
    private int paymentsChecked;

    @Column(name = "refunds_checked", nullable = false)
    private int refundsChecked;

    @Column(name = "payouts_checked", nullable = false)
    private int payoutsChecked;

    @Column(name = "journals_checked", nullable = false)
    private int journalsChecked;

    @Column(name = "gateway_checked", nullable = false)
    private int gatewayChecked;

    @Column(name = "gateway_skipped", nullable = false)
    private int gatewaySkipped;

    @Column(name = "mismatch_count", nullable = false)
    private int mismatchCount;

    @Column(length = 500)
    private String error;

    protected ReconciliationRun() {
    }

    public ReconciliationRun(LocalDate day, RunTrigger trigger, UUID startedBy, Instant now) {
        this.id = UUID.randomUUID();
        this.day = day;
        this.status = RunStatus.RUNNING;
        this.trigger = trigger;
        this.startedBy = startedBy;
        this.startedAt = now;
    }

    public void complete(CheckCounts counts, int mismatches, Instant now) {
        paymentsChecked = counts.payments();
        refundsChecked = counts.refunds();
        payoutsChecked = counts.payouts();
        journalsChecked = counts.journals();
        gatewayChecked = counts.gatewayChecked();
        gatewaySkipped = counts.gatewaySkipped();
        mismatchCount = mismatches;
        status = RunStatus.COMPLETED;
        finishedAt = now;
    }

    public void fail(String reason, Instant now) {
        status = RunStatus.FAILED;
        error = reason == null ? "Unknown error" : reason.substring(0, Math.min(reason.length(), 500));
        finishedAt = now;
    }

    public UUID getId() {
        return id;
    }

    public LocalDate getDay() {
        return day;
    }

    public RunStatus getStatus() {
        return status;
    }

    public RunTrigger getTrigger() {
        return trigger;
    }

    public UUID getStartedBy() {
        return startedBy;
    }

    public Instant getStartedAt() {
        return startedAt;
    }

    public Instant getFinishedAt() {
        return finishedAt;
    }

    public CheckCounts counts() {
        return new CheckCounts(paymentsChecked, refundsChecked, payoutsChecked, journalsChecked, gatewayChecked,
                gatewaySkipped);
    }

    public int getMismatchCount() {
        return mismatchCount;
    }

    public String getError() {
        return error;
    }
}
