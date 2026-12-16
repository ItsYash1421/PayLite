package com.genzpay.appconfig.api;

import com.genzpay.appconfig.domain.BannerLayout;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record BannerSlotRequest(
        @NotNull BannerLayout layout,
        @NotNull @Min(0) @Max(30) Integer autoAdvanceSeconds,
        @NotNull @Min(1) @Max(10) Integer maxBanners) {
}
