package com.genzpay.appconfig.api;

import com.genzpay.appconfig.domain.Banner;
import com.genzpay.appconfig.domain.BannerArt;
import com.genzpay.appconfig.domain.BannerPlacement;
import com.genzpay.appconfig.domain.BannerTarget;
import com.genzpay.appconfig.domain.BannerTone;
import java.util.UUID;

public record HomeBannerResponse(
        UUID id,
        String title,
        String body,
        BannerArt art,
        BannerTone tone,
        String ctaLabel,
        BannerTarget ctaTarget,
        String imageUrl,
        BannerPlacement placement) {

    public static HomeBannerResponse from(Banner banner) {
        return new HomeBannerResponse(banner.getId(), banner.getTitle(), banner.getBody(), banner.getArt(),
                banner.getTone(), banner.getCtaLabel(), banner.getCtaTarget(),
                banner.getImageId() == null ? banner.getImageUrl() : BannerImageResponse.pathOf(banner.getImageId()),
                banner.getPlacement());
    }
}
