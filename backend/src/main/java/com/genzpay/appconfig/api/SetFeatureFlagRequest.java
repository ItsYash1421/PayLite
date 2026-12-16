package com.genzpay.appconfig.api;

import jakarta.validation.constraints.NotNull;

public record SetFeatureFlagRequest(@NotNull Boolean enabled) {
}
