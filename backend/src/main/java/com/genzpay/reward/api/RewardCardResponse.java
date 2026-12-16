package com.genzpay.reward.api;

import com.genzpay.reward.domain.RewardCardStatus;
import java.time.Instant;
import java.util.UUID;

public record RewardCardResponse(
        UUID id,
        RewardCardStatus status,
        Integer coins,
        UUID paymentId,
        long paymentAmountPaise,
        String merchantName,
        Instant createdAt,
        Instant revealedAt) {
}
