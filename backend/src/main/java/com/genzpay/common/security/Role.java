package com.genzpay.common.security;

public enum Role {
    CUSTOMER,
    MERCHANT_ADMIN,
    MERCHANT_VIEWER,
    PLATFORM_ADMIN;

    public String authority() {
        return "ROLE_" + name();
    }
}
