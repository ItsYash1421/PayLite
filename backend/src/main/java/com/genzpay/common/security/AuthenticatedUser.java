package com.genzpay.common.security;

import java.util.UUID;

public record AuthenticatedUser(UUID userId, String email, Role role, UUID merchantId) {
}
