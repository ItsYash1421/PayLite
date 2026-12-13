package com.genzpay.common.idempotency;

public record StoredResponse(int status, String contentType, byte[] body) {
}
