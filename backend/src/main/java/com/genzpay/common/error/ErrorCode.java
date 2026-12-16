package com.genzpay.common.error;

import org.springframework.http.HttpStatus;

public enum ErrorCode {
    VALIDATION_FAILED(HttpStatus.BAD_REQUEST, "Request validation failed"),
    MALFORMED_REQUEST(HttpStatus.BAD_REQUEST, "Request body could not be read"),
    UNAUTHENTICATED(HttpStatus.UNAUTHORIZED, "Authentication is required"),
    INVALID_CREDENTIALS(HttpStatus.UNAUTHORIZED, "Email or password is incorrect"),
    FORBIDDEN(HttpStatus.FORBIDDEN, "You do not have access to this resource"),
    NOT_FOUND(HttpStatus.NOT_FOUND, "Resource not found"),
    METHOD_NOT_ALLOWED(HttpStatus.METHOD_NOT_ALLOWED, "Method not allowed"),
    EMAIL_TAKEN(HttpStatus.CONFLICT, "An account with this email already exists"),
    DUPLICATE_REFERENCE(HttpStatus.CONFLICT, "A journal with this reference already exists"),
    IDEMPOTENCY_KEY_REQUIRED(HttpStatus.BAD_REQUEST, "Idempotency-Key header is required"),
    IDEMPOTENCY_KEY_INVALID(HttpStatus.BAD_REQUEST, "Idempotency-Key header must be 1 to 255 characters"),
    IDEMPOTENCY_KEY_REUSED(HttpStatus.UNPROCESSABLE_ENTITY, "Idempotency-Key was already used with a different request"),
    IDEMPOTENCY_IN_PROGRESS(HttpStatus.CONFLICT, "A request with this Idempotency-Key is still being processed"),
    INSUFFICIENT_FUNDS(HttpStatus.UNPROCESSABLE_ENTITY, "Insufficient balance"),
    UNBALANCED_JOURNAL(HttpStatus.UNPROCESSABLE_ENTITY, "Journal postings must sum to zero"),
    INVALID_JOURNAL(HttpStatus.UNPROCESSABLE_ENTITY, "Journal is not valid"),
    INVALID_PAYMENT_STATE(HttpStatus.CONFLICT, "Payment is not in a state that allows this"),
    INVALID_MERCHANT_STATE(HttpStatus.CONFLICT, "Merchant is not in a state that allows this"),
    INVALID_PAYOUT_STATE(HttpStatus.CONFLICT, "Payout is not in a state that allows this"),
    MERCHANT_NOT_ACTIVE(HttpStatus.CONFLICT, "This merchant is not accepting payments"),
    PIN_NOT_SET(HttpStatus.CONFLICT, "Set a payment PIN first"),
    INCORRECT_PIN(HttpStatus.UNPROCESSABLE_ENTITY, "Incorrect PIN"),
    PIN_LOCKED(HttpStatus.LOCKED, "Too many wrong PINs. Try again later"),
    WEAK_PIN(HttpStatus.UNPROCESSABLE_ENTITY, "Pick a PIN that isn't repeated or sequential digits"),
    REFUND_EXCEEDS_PAYMENT(HttpStatus.UNPROCESSABLE_ENTITY, "Refund is larger than the refundable amount"),
    INVALID_GATEWAY_SIGNATURE(HttpStatus.BAD_REQUEST, "Gateway signature is not valid"),
    PAYMENT_NOT_CAPTURED(HttpStatus.CONFLICT, "The gateway has not captured this payment"),
    GATEWAY_UNAVAILABLE(HttpStatus.BAD_GATEWAY, "Payment gateway is not reachable"),
    INVALID_REWARD_STATE(HttpStatus.CONFLICT, "Reward card is not in a state that allows this"),
    IMAGE_NOT_ACCEPTED(HttpStatus.UNPROCESSABLE_ENTITY, "Upload a PNG or JPEG of at most 1 MB and 4096 pixels a side"),
    IMAGE_NAME_TAKEN(HttpStatus.CONFLICT, "Another image already uses this name"),
    NOT_ENOUGH_COINS(HttpStatus.UNPROCESSABLE_ENTITY, "Not enough coins"),
    FEATURE_DISABLED(HttpStatus.FORBIDDEN, "This feature is turned off right now"),
    INVALID_WEBHOOK_URL(HttpStatus.UNPROCESSABLE_ENTITY, "Use a public https URL for webhooks"),
    TOO_MANY_WEBHOOK_ENDPOINTS(HttpStatus.CONFLICT, "This merchant already has the most webhook endpoints allowed"),
    INVALID_DELIVERY_STATE(HttpStatus.CONFLICT, "Webhook delivery is not in a state that allows this"),
    RECONCILIATION_RUNNING(HttpStatus.CONFLICT, "A reconciliation for this day is already running"),
    INVALID_MISMATCH_STATE(HttpStatus.CONFLICT, "Mismatch is not in a state that allows this"),
    INVALID_RELEASE_STATE(HttpStatus.CONFLICT, "App release is not in a state that allows this"),
    RELEASE_FILES_MISSING(HttpStatus.CONFLICT, "Upload every file of the release before publishing it"),
    BLOB_HASH_MISMATCH(HttpStatus.UNPROCESSABLE_ENTITY, "The uploaded bytes do not match the sha256 in the path"),
    INTERNAL_ERROR(HttpStatus.INTERNAL_SERVER_ERROR, "Something went wrong");

    private final HttpStatus status;
    private final String defaultMessage;

    ErrorCode(HttpStatus status, String defaultMessage) {
        this.status = status;
        this.defaultMessage = defaultMessage;
    }

    public HttpStatus status() {
        return status;
    }

    public String defaultMessage() {
        return defaultMessage;
    }
}
