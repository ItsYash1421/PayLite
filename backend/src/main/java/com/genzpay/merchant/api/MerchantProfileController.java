package com.genzpay.merchant.api;

import com.genzpay.common.security.AuthenticatedUser;
import com.genzpay.merchant.service.MerchantProfileService;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/merchant")
@PreAuthorize("hasAnyRole('MERCHANT_ADMIN', 'MERCHANT_VIEWER')")
public class MerchantProfileController {

    private final MerchantProfileService profileService;

    public MerchantProfileController(MerchantProfileService profileService) {
        this.profileService = profileService;
    }

    @GetMapping("/profile")
    public MerchantProfileResponse profile(@AuthenticationPrincipal AuthenticatedUser user) {
        return profileService.profile(user.merchantId());
    }

    @PostMapping("/kyc")
    @PreAuthorize("hasRole('MERCHANT_ADMIN')")
    public MerchantProfileResponse submitKyc(@AuthenticationPrincipal AuthenticatedUser user,
            @Valid @RequestBody SubmitKycRequest request) {
        return profileService.submitKyc(user, request);
    }
}
