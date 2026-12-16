package com.genzpay.statement.service;

import com.genzpay.statement.domain.StatementEntryKind;
import java.time.Instant;

public record StatementLine(
        Instant at,
        StatementEntryKind kind,
        String counterparty,
        String reference,
        long creditPaise,
        long debitPaise,
        long balancePaise) {

    public String title() {
        return kind.title(counterparty);
    }
}
