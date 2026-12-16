package com.genzpay.auth.api;

import java.time.Instant;

public record PinStatusResponse(boolean set, int attemptsLeft, Instant lockedUntil) {
}
