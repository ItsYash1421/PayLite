package com.genzpay.merchant.api;

import com.genzpay.common.security.Role;
import com.genzpay.merchant.domain.InviteStatus;
import com.genzpay.merchant.domain.TeamInvite;
import java.time.Instant;
import java.util.UUID;

public record TeamInviteResponse(UUID id, String email, Role role, InviteStatus status, Instant createdAt,
        Instant expiresAt) {

    public static TeamInviteResponse from(TeamInvite invite, Instant now) {
        return new TeamInviteResponse(invite.getId(), invite.getEmail(), invite.getRole(), invite.statusAt(now),
                invite.getCreatedAt(), invite.getExpiresAt());
    }
}
