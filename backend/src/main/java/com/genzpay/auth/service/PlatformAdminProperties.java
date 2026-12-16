package com.genzpay.auth.service;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties("genzpay.admin")
public record PlatformAdminProperties(String email, String password, String fullName) {

    public boolean configured() {
        return email != null && !email.isBlank() && password != null && !password.isBlank();
    }
}
