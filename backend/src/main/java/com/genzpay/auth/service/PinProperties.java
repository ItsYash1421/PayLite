package com.genzpay.auth.service;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

@Validated
@ConfigurationProperties("genzpay.pin")
public record PinProperties(@Min(1) int maxAttempts, @NotNull Duration lockDuration) {
}
