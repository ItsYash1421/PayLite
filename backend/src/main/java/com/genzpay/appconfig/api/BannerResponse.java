package com.genzpay.appconfig.api;

import com.genzpay.appconfig.domain.Banner;
import com.genzpay.appconfig.domain.BannerArt;
import com.genzpay.appconfig.domain.BannerAudience;
import com.genzpay.appconfig.domain.BannerTarget;
import com.genzpay.appconfig.domain.BannerTone;
import java.time.Instant;
import java.util.UUID;

public record BannerResponse(
        UUID id,
        String title,
        String body,
        BannerArt art,
        BannerTone tone,
        String ctaLabel,
        BannerTarget ctaTarget,
        String imageUrl,
        BannerAudience audience,
        int priority,
        boolean active,
        Instant startsAt,
        Instant endsAt,
        Instant updatedAt) {

    public static BannerResponse from(Banner banner) {
        return new BannerResponse(banner.getId(), banner.getTitle(), banner.getBody(), banner.getArt(),
                banner.getTone(), banner.getCtaLabel(), banner.getCtaTarget(), banner.getImageUrl(),
                banner.getAudience(), banner.getPriority(), banner.isActive(), banner.getStartsAt(),
                banner.getEndsAt(), banner.getUpdatedAt());
    }
}
