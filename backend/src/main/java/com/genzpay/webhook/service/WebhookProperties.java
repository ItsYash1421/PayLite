package com.genzpay.webhook.service;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.time.Duration;
import java.util.List;
import java.util.Optional;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

@Validated
@ConfigurationProperties("genzpay.webhooks")
public record WebhookProperties(
        @NotNull Duration dispatchInterval,
        @Min(1) int batchSize,
        @NotNull Duration lease,
        @NotNull Duration connectTimeout,
        @NotNull Duration requestTimeout,
        @NotNull List<Duration> retryDelays,
        @Min(1) int maxEndpoints,
        boolean allowPrivateUrls) {

    public Optional<Duration> retryDelayAfter(int failedAttempts) {
        return failedAttempts <= retryDelays.size()
                ? Optional.of(retryDelays.get(failedAttempts - 1))
                : Optional.empty();
    }
}
