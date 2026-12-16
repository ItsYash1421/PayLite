package com.genzpay.auth.api;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

public record SetPinRequest(
        @NotNull @Pattern(regexp = "\\d{4}", message = "PIN must be 4 digits") String pin,
        @Pattern(regexp = "\\d{4}", message = "PIN must be 4 digits") String currentPin) {

    @Override
    public String toString() {
        return "SetPinRequest[pin=****, currentPin=****]";
    }
}
