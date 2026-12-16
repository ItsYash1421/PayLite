package com.genzpay.appconfig.api;

import com.genzpay.appconfig.domain.BannerLayout;
import com.genzpay.appconfig.domain.BannerSlot;

public record HomeSlotResponse(BannerLayout layout, int autoAdvanceSeconds) {

    public static HomeSlotResponse from(BannerSlot slot) {
        return new HomeSlotResponse(slot.getLayout(), slot.getAutoAdvanceSeconds());
    }
}
