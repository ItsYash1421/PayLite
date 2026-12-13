package com.genzpay.common.idempotency;

public record IdempotencyRecord(String requestHash, IdempotencyStatus status, StoredResponse response) {
}
