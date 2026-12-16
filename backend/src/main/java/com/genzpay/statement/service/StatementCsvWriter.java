package com.genzpay.statement.service;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import org.springframework.stereotype.Component;

@Component
public class StatementCsvWriter {

    private static final String BYTE_ORDER_MARK = "﻿";
    private static final List<String> HEADER =
            List.of("Date", "Time", "Type", "Details", "Reference", "Money in (INR)", "Money out (INR)", "Balance (INR)");

    public byte[] write(Statement statement) {
        StringBuilder out = new StringBuilder(BYTE_ORDER_MARK);
        row(out, HEADER);
        row(out, List.of(statement.range().from().toString(), "", "Opening balance", "", "", "", "",
                StatementText.plain(statement.openingPaise())));
        for (StatementLine line : statement.lines()) {
            row(out, List.of(
                    StatementText.isoDate(line.at(), statement.zone()),
                    StatementText.isoTime(line.at(), statement.zone()),
                    line.kind().label(),
                    line.title(),
                    line.reference(),
                    line.creditPaise() > 0 ? StatementText.plain(line.creditPaise()) : "",
                    line.debitPaise() > 0 ? StatementText.plain(line.debitPaise()) : "",
                    StatementText.plain(line.balancePaise())));
        }
        row(out, List.of(statement.range().to().toString(), "", "Closing balance", "", "",
                StatementText.plain(statement.moneyInPaise()), StatementText.plain(statement.moneyOutPaise()),
                StatementText.plain(statement.closingPaise())));
        return out.toString().getBytes(StandardCharsets.UTF_8);
    }

    private static void row(StringBuilder out, List<String> cells) {
        out.append(cells.stream().map(StatementCsvWriter::cell).collect(Collectors.joining(","))).append("\r\n");
    }

    private static String cell(String value) {
        String safe = startsLikeFormula(value) ? "'" + value : value;
        boolean quote = Stream.of(",", "\"", "\n", "\r").anyMatch(safe::contains);
        return quote ? "\"" + safe.replace("\"", "\"\"") + "\"" : safe;
    }

    private static boolean startsLikeFormula(String value) {
        return !value.isEmpty() && "=+-@\t".indexOf(value.charAt(0)) >= 0 && !value.matches("-?\\d+\\.\\d{2}");
    }
}
