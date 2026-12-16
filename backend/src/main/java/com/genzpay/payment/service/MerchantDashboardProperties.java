package com.genzpay.payment.service;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.time.Duration;
import java.time.ZoneId;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

@Validated
@ConfigurationProperties("genzpay.dashboard")
public record MerchantDashboardProperties(
        @NotNull ZoneId timezone,
        @Min(1) @Max(366) int maxOverviewDays,
        @NotNull Duration streamTimeout,
        @NotNull Duration heartbeatInterval) {
}
