package com.genzpay.common.error;

import com.fasterxml.jackson.annotation.JsonInclude;
import java.time.Instant;
import java.util.List;

@JsonInclude(JsonInclude.Include.NON_EMPTY)
public record ApiError(
        Instant timestamp,
        int status,
        String code,
        String message,
        String path,
        List<FieldViolation> fieldErrors) {

    public record FieldViolation(String field, String message) {
    }

    public static ApiError of(ErrorCode code, String message, String path) {
        return of(code, message, path, List.of());
    }

    public static ApiError of(ErrorCode code, String message, String path, List<FieldViolation> fieldErrors) {
        return new ApiError(Instant.now(), code.status().value(), code.name(), message, path, fieldErrors);
    }
}
