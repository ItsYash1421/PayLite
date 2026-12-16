package com.genzpay.appconfig.domain;

import java.time.Instant;

public record BannerContent(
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
        Instant endsAt) {
}
