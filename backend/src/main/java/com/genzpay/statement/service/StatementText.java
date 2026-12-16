package com.genzpay.statement.service;

import com.genzpay.common.money.Money;
import com.genzpay.common.time.DayRange;
import com.genzpay.statement.domain.StatementFormat;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.Locale;

public final class StatementText {

    private static final DateTimeFormatter LONG_DATE = DateTimeFormatter.ofPattern("d MMM yyyy", Locale.ENGLISH);
    private static final DateTimeFormatter SHORT_DATE = DateTimeFormatter.ofPattern("d MMM", Locale.ENGLISH);
    private static final DateTimeFormatter TIME = DateTimeFormatter.ofPattern("h:mm a", Locale.ENGLISH);
    private static final DateTimeFormatter ZONE = DateTimeFormatter.ofPattern("zzz", Locale.ENGLISH);
    private static final DateTimeFormatter ISO_TIME = DateTimeFormatter.ofPattern("HH:mm", Locale.ENGLISH);

    private StatementText() {
    }

    public static String rupees(long paise) {
        return Money.ofPaise(paise).display();
    }

    public static String plain(long paise) {
        String sign = paise < 0 ? "-" : "";
        long abs = Math.abs(paise);
        return sign + (abs / 100) + "." + String.format("%02d", abs % 100);
    }

    public static String longDate(LocalDate date) {
        return LONG_DATE.format(date);
    }

    public static String shortDate(Instant at, ZoneId zone) {
        return SHORT_DATE.format(at.atZone(zone));
    }

    public static String time(Instant at, ZoneId zone) {
        return TIME.format(at.atZone(zone)).toLowerCase(Locale.ENGLISH);
    }

    public static String isoDate(Instant at, ZoneId zone) {
        return at.atZone(zone).toLocalDate().toString();
    }

    public static String isoTime(Instant at, ZoneId zone) {
        return ISO_TIME.format(at.atZone(zone));
    }

    public static String zone(Instant at, ZoneId zone) {
        return ZONE.format(at.atZone(zone));
    }

    public static String period(DayRange range) {
        return longDate(range.from()) + " to " + longDate(range.to());
    }

    public static String generated(Instant at, ZoneId zone) {
        return longDate(at.atZone(zone).toLocalDate()) + ", " + time(at, zone);
    }

    public static String fileName(DayRange range, StatementFormat format) {
        return "genzpay-statement-" + range.from() + "-to-" + range.to() + "." + format.extension();
    }
}
