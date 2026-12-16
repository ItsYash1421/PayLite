package com.genzpay.appconfig.domain;

import java.time.Instant;
import java.util.UUID;

public record BannerImageSummary(UUID id, String name, String contentType, int width, int height, int sizeBytes,
        Instant createdAt) {
}
