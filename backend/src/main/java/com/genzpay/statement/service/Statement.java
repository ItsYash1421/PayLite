package com.genzpay.statement.service;

import com.genzpay.common.time.DayRange;
import java.time.Instant;
import java.time.ZoneId;
import java.util.List;

public record Statement(
        String holderName,
        String holderEmail,
        String walletReference,
        DayRange range,
        ZoneId zone,
        Instant generatedAt,
        long openingPaise,
        long moneyInPaise,
        long moneyOutPaise,
        long closingPaise,
        List<StatementLine> lines) {
}
