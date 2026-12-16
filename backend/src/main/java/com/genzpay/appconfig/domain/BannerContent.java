package com.genzpay.appconfig.domain;

import java.time.Instant;
import java.util.UUID;

public record BannerContent(
        String title,
        String body,
        BannerArt art,
        BannerTone tone,
        String ctaLabel,
        BannerTarget ctaTarget,
        String imageUrl,
        UUID imageId,
        BannerPlacement placement,
        BannerAudience audience,
        int priority,
        boolean active,
        Instant startsAt,
        Instant endsAt) {
}
