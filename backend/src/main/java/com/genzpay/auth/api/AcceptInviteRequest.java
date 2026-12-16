package com.genzpay.auth.api;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record AcceptInviteRequest(
        @NotBlank @Size(max = 120) String fullName,
        @NotBlank @Size(min = 8, max = 72) String password) {
}
