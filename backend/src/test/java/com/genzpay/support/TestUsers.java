package com.genzpay.support;

import com.genzpay.auth.api.AuthResponse;
import com.genzpay.auth.api.LoginRequest;
import com.genzpay.auth.api.SignupRequest;
import com.genzpay.auth.api.SignupType;
import com.genzpay.auth.service.AuthService;
import java.util.UUID;
import org.springframework.stereotype.Component;

@Component
public class TestUsers {

    public static final String PASSWORD = "correct-horse-1";
    public static final String ADMIN_EMAIL = "admin@genzpay.test";
    public static final String ADMIN_PASSWORD = "admin-password-1";

    private final AuthService authService;

    public TestUsers(AuthService authService) {
        this.authService = authService;
    }

    public static String uniqueEmail() {
        return "user-" + UUID.randomUUID() + "@genzpay.dev";
    }

    public AuthResponse customer() {
        return authService.signup(new SignupRequest(uniqueEmail(), PASSWORD, "Test Customer", SignupType.CUSTOMER,
                null));
    }

    public AuthResponse merchant() {
        return authService.signup(new SignupRequest(uniqueEmail(), PASSWORD, "Test Admin", SignupType.MERCHANT,
                "Chai Point"));
    }

    public AuthResponse platformAdmin() {
        return authService.login(new LoginRequest(ADMIN_EMAIL, ADMIN_PASSWORD));
    }
}
