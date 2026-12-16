package com.genzpay.support;

import com.genzpay.auth.api.AuthResponse;
import com.genzpay.auth.api.LoginRequest;
import com.genzpay.auth.api.SetPinRequest;
import com.genzpay.auth.api.SignupRequest;
import com.genzpay.auth.api.SignupType;
import com.genzpay.auth.api.UserResponse;
import com.genzpay.auth.service.AuthService;
import com.genzpay.auth.service.PaymentPinService;
import com.genzpay.common.security.AuthenticatedUser;
import com.genzpay.merchant.api.SubmitKycRequest;
import com.genzpay.merchant.domain.BusinessCategory;
import com.genzpay.merchant.domain.BusinessType;
import com.genzpay.merchant.service.AdminMerchantService;
import com.genzpay.merchant.service.MerchantProfileService;
import java.util.UUID;
import org.springframework.stereotype.Component;

@Component
public class TestUsers {

    public static final String PASSWORD = "correct-horse-1";
    public static final String ADMIN_EMAIL = "admin@genzpay.test";
    public static final String ADMIN_PASSWORD = "admin-password-1";
    public static final String MERCHANT_OWNER = "Test Admin";
    public static final String PIN = "2580";

    private final AuthService authService;
    private final MerchantProfileService profileService;
    private final AdminMerchantService adminMerchantService;
    private final PaymentPinService pinService;

    public TestUsers(AuthService authService, MerchantProfileService profileService,
            AdminMerchantService adminMerchantService, PaymentPinService pinService) {
        this.authService = authService;
        this.profileService = profileService;
        this.adminMerchantService = adminMerchantService;
        this.pinService = pinService;
    }

    public static String uniqueEmail() {
        return "user-" + UUID.randomUUID() + "@genzpay.dev";
    }

    public static SubmitKycRequest kyc() {
        return new SubmitKycRequest("Chai Point", BusinessType.PROPRIETORSHIP, BusinessCategory.FOOD_AND_BEVERAGES,
                "Bengaluru", "ABCPM1234K", null, MERCHANT_OWNER, "123456784821", "HDFC0001234");
    }

    public static AuthenticatedUser principal(AuthResponse auth) {
        UserResponse user = auth.user();
        return new AuthenticatedUser(user.id(), user.email(), user.role(), user.merchantId());
    }

    public AuthResponse customer() {
        AuthResponse customer = customerWithoutPin();
        pinService.set(customer.user().id(), new SetPinRequest(PIN, null));
        return customer;
    }

    public AuthResponse customerWithoutPin() {
        return authService.signup(new SignupRequest(uniqueEmail(), PASSWORD, "Test Customer", SignupType.CUSTOMER,
                null));
    }

    public AuthResponse pendingMerchant() {
        return authService.signup(new SignupRequest(uniqueEmail(), PASSWORD, MERCHANT_OWNER, SignupType.MERCHANT,
                "Chai Point"));
    }

    public AuthResponse merchant() {
        AuthResponse merchant = pendingMerchant();
        profileService.submitKyc(principal(merchant), kyc());
        adminMerchantService.approve(merchant.user().merchantId(), principal(platformAdmin()));
        return merchant;
    }

    public AuthResponse platformAdmin() {
        return authService.login(new LoginRequest(ADMIN_EMAIL, ADMIN_PASSWORD));
    }
}
