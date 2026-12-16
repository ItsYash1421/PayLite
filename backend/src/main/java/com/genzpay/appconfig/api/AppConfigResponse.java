package com.genzpay.appconfig.api;

import com.genzpay.appconfig.domain.BannerPlacement;
import com.genzpay.appconfig.domain.FeatureFlagKey;
import java.util.List;
import java.util.Map;

public record AppConfigResponse(Map<FeatureFlagKey, Boolean> flags, List<HomeBannerResponse> banners,
        Map<BannerPlacement, HomeSlotResponse> slots) {
}
