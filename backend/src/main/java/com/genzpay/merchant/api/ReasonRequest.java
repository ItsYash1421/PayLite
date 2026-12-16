package com.genzpay.merchant.api;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ReasonRequest(@NotBlank @Size(max = 255) String reason) {

    public ReasonRequest {
        reason = reason == null ? null : reason.trim();
    }
}
