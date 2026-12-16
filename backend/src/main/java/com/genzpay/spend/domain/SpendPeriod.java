package com.genzpay.spend.domain;

import java.time.LocalDate;

public enum SpendPeriod {
    WEEK("day", 7),
    MONTH("day", 30),
    YEAR("month", 12);

    private final String bucketUnit;
    private final int bucketCount;

    SpendPeriod(String bucketUnit, int bucketCount) {
        this.bucketUnit = bucketUnit;
        this.bucketCount = bucketCount;
    }

    public String bucketUnit() {
        return bucketUnit;
    }

    public int bucketCount() {
        return bucketCount;
    }

    public LocalDate firstBucket(LocalDate today) {
        return this == YEAR ? today.withDayOfMonth(1).minusMonths(bucketCount - 1L) : today.minusDays(bucketCount - 1L);
    }

    public LocalDate nextBucket(LocalDate bucket) {
        return this == YEAR ? bucket.plusMonths(1) : bucket.plusDays(1);
    }

    public LocalDate previousStart(LocalDate start) {
        return this == YEAR ? start.minusMonths(bucketCount) : start.minusDays(bucketCount);
    }
}
