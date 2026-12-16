package com.genzpay.appconfig.api;

import com.genzpay.appconfig.service.BannerService;
import com.genzpay.appconfig.service.FeatureFlagService;
import com.genzpay.common.security.AuthenticatedUser;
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

    public AppConfigController(FeatureFlagService flags, BannerService banners) {
        this.flags = flags;
        this.banners = banners;
    }

    @GetMapping
    public AppConfigResponse config(@AuthenticationPrincipal AuthenticatedUser user) {
        return new AppConfigResponse(flags.snapshot(), banners.forCustomer(user.userId()));
    }
}
