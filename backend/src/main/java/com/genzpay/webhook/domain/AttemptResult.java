package com.genzpay.webhook.domain;

public record AttemptResult(Integer statusCode, String error, long durationMillis, String responseBody) {

    public boolean succeeded() {
        return statusCode != null && statusCode >= 200 && statusCode < 300;
    }
}
