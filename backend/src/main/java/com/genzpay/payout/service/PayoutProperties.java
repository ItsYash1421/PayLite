package com.genzpay.payout.service;

import jakarta.validation.constraints.NotNull;
import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

@Validated
@ConfigurationProperties("genzpay.payouts")
public record PayoutProperties(@NotNull Duration settleAfter, @NotNull Duration settleInterval) {
}
