package com.genzpay.appconfig.api;

import com.genzpay.appconfig.domain.BannerLayout;
import com.genzpay.appconfig.domain.BannerPlacement;
import com.genzpay.appconfig.domain.BannerSlot;
import java.time.Instant;

public record BannerSlotResponse(BannerPlacement placement, BannerLayout layout, int autoAdvanceSeconds,
        int maxBanners, Instant updatedAt) {

    public static BannerSlotResponse from(BannerSlot slot) {
        return new BannerSlotResponse(slot.getPlacement(), slot.getLayout(), slot.getAutoAdvanceSeconds(),
                slot.getMaxBanners(), slot.getUpdatedAt());
    }
}
