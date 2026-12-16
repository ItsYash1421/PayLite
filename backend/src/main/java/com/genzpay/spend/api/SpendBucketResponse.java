package com.genzpay.spend.api;

import java.time.LocalDate;

public record SpendBucketResponse(LocalDate start, long totalPaise, long count) {
}
