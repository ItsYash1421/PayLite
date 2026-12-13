package com.genzpay.auth.api;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record SignupRequest(
        @NotBlank @Email @Size(max = 254) String email,
        @NotBlank @Size(min = 8, max = 72) String password,
        @NotBlank @Size(max = 120) String fullName,
        SignupType type,
        @Size(max = 120) String businessName) {

    public SignupType typeOrDefault() {
        return type == null ? SignupType.CUSTOMER : type;
    }
}
