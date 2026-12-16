package com.genzpay.webhook.api;

import com.genzpay.webhook.domain.WebhookAttempt;
import java.time.Instant;

public record WebhookAttemptResponse(int attempt, Instant attemptedAt, Integer statusCode, String error,
        int durationMs, String responseBody) {

    public static WebhookAttemptResponse from(WebhookAttempt attempt) {
        return new WebhookAttemptResponse(attempt.getAttempt(), attempt.getAttemptedAt(), attempt.getStatusCode(),
                attempt.getError(), attempt.getDurationMs(), attempt.getResponseBody());
    }
}
