package com.genzpay.auth.api;

import com.genzpay.auth.domain.User;
import com.genzpay.common.security.Role;
import java.util.UUID;

public record UserResponse(UUID id, String email, String fullName, Role role, UUID merchantId) {

    public static UserResponse from(User user) {
        return new UserResponse(user.getId(), user.getEmail(), user.getFullName(), user.getRole(),
                user.getMerchantId());
    }
}
