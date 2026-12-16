package com.genzpay.payment.api;

import java.time.LocalDate;

public record DailyVolumeResponse(LocalDate date, long volumePaise, long capturedCount) {
}
