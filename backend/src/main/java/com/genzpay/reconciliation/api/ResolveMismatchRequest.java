package com.genzpay.reconciliation.api;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ResolveMismatchRequest(@NotBlank @Size(max = 300) String note) {
}
