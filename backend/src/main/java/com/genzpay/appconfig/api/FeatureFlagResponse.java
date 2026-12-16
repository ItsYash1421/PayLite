package com.genzpay.appconfig.api;

import com.genzpay.appconfig.domain.FeatureFlag;
import com.genzpay.appconfig.domain.FeatureFlagKey;
import java.time.Instant;

public record FeatureFlagResponse(FeatureFlagKey key, boolean enabled, String description, Instant updatedAt) {

    public static FeatureFlagResponse from(FeatureFlag flag) {
        return new FeatureFlagResponse(flag.getKey(), flag.isEnabled(), flag.getDescription(), flag.getUpdatedAt());
    }
}
