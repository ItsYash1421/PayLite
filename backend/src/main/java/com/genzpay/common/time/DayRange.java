package com.genzpay.common.time;

import com.genzpay.common.error.ApiException;
import com.genzpay.common.error.ErrorCode;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;

public record DayRange(LocalDate from, LocalDate to) {

    public static final int MAX_DAYS = 366;

    public static DayRange of(LocalDate from, LocalDate to) {
        if (from == null || to == null) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "Give both from and to dates");
        }
        if (to.isBefore(from)) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "The end date is before the start date");
        }
        if (ChronoUnit.DAYS.between(from, to) + 1 > MAX_DAYS) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "Pick at most " + MAX_DAYS + " days");
        }
        return new DayRange(from, to);
    }

    public Instant start(ZoneId zone) {
        return from.atStartOfDay(zone).toInstant();
    }

    public Instant end(ZoneId zone) {
        return to.plusDays(1).atStartOfDay(zone).toInstant();
    }
}
