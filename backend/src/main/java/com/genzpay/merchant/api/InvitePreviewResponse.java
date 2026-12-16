package com.genzpay.merchant.api;

import com.genzpay.common.security.Role;
import java.time.Instant;

public record InvitePreviewResponse(String email, String businessName, Role role, Instant expiresAt) {
}
