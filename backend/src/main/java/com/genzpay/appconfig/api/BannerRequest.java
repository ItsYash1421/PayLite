package com.genzpay.appconfig.api;

import com.genzpay.appconfig.domain.BannerArt;
import com.genzpay.appconfig.domain.BannerAudience;
import com.genzpay.appconfig.domain.BannerContent;
import com.genzpay.appconfig.domain.BannerPlacement;
import com.genzpay.appconfig.domain.BannerTarget;
import com.genzpay.appconfig.domain.BannerTone;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.UUID;

public record BannerRequest(
        @NotBlank @Size(max = 60) String title,
        @NotBlank @Size(max = 120) String body,
        @NotNull BannerArt art,
        @NotNull BannerTone tone,
        @Size(min = 1, max = 30) String ctaLabel,
        BannerTarget ctaTarget,
        @Size(max = 500) @Pattern(regexp = "https://\\S+", message = "must be an https URL") String imageUrl,
        UUID imageId,
        BannerPlacement placement,
        @NotNull BannerAudience audience,
        @Min(0) @Max(1000) int priority,
        Boolean active,
        Instant startsAt,
        Instant endsAt) {

    public BannerContent toContent() {
        return new BannerContent(title.trim(), body.trim(), art, tone, ctaLabel == null ? null : ctaLabel.trim(),
                ctaTarget, imageUrl, imageId, placement == null ? BannerPlacement.STRIP : placement, audience, priority, active == null || active, startsAt, endsAt);
    }
}
