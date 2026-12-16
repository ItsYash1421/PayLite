package com.genzpay.appconfig.api;

import com.genzpay.appconfig.domain.BannerPlacement;
import com.genzpay.appconfig.domain.BannerSlot;
import com.genzpay.appconfig.service.BannerService;
import com.genzpay.appconfig.service.BannerSlotService;
import com.genzpay.appconfig.service.FeatureFlagService;
import com.genzpay.common.security.AuthenticatedUser;
import java.util.EnumMap;
import java.util.Map;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/app/config")
@PreAuthorize("hasRole('CUSTOMER')")
public class AppConfigController {

    private final FeatureFlagService flags;
    private final BannerService banners;
    private final BannerSlotService slots;

    public AppConfigController(FeatureFlagService flags, BannerService banners, BannerSlotService slots) {
        this.flags = flags;
        this.banners = banners;
        this.slots = slots;
    }

    @GetMapping
    public AppConfigResponse config(@AuthenticationPrincipal AuthenticatedUser user) {
        Map<BannerPlacement, BannerSlot> current = slots.snapshot();
        Map<BannerPlacement, HomeSlotResponse> home = new EnumMap<>(BannerPlacement.class);
        current.forEach((placement, slot) -> home.put(placement, HomeSlotResponse.from(slot)));
        return new AppConfigResponse(flags.snapshot(), banners.forCustomer(user.userId(), current), home);
    }
}
