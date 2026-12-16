package com.genzpay.merchant.api;

import com.genzpay.auth.domain.User;
import com.genzpay.common.security.Role;
import java.time.Instant;
import java.util.UUID;

public record TeamMemberResponse(UUID id, String fullName, String email, Role role, Instant joinedAt) {

    public static TeamMemberResponse from(User user) {
        return new TeamMemberResponse(user.getId(), user.getFullName(), user.getEmail(), user.getRole(),
                user.getCreatedAt());
    }
}
