package com.genzpay.appconfig.api;

import com.genzpay.appconfig.domain.BannerImage;
import com.genzpay.appconfig.domain.BannerImageSummary;
import java.time.Instant;
import java.util.UUID;

public record BannerImageResponse(UUID id, String name, String contentType, int width, int height, int sizeBytes,
        String url, Instant createdAt) {

    public static String pathOf(UUID imageId) {
        return "/api/v1/banner-images/" + imageId;
    }

    public static BannerImageResponse from(BannerImage image) {
        return new BannerImageResponse(image.getId(), image.getName(), image.getContentType(), image.getWidth(),
                image.getHeight(), image.getSizeBytes(), pathOf(image.getId()), image.getCreatedAt());
    }

    public static BannerImageResponse from(BannerImageSummary image) {
        return new BannerImageResponse(image.id(), image.name(), image.contentType(), image.width(), image.height(),
                image.sizeBytes(), pathOf(image.id()), image.createdAt());
    }
}
