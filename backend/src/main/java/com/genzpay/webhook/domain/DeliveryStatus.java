package com.genzpay.webhook.domain;

import java.util.EnumSet;
import java.util.Map;
import java.util.Set;

public enum DeliveryStatus {
    PENDING,
    RETRYING,
    SUCCEEDED,
    DEAD;

    private static final Map<DeliveryStatus, Set<DeliveryStatus>> NEXT = Map.of(
            PENDING, EnumSet.of(SUCCEEDED, RETRYING, DEAD),
            RETRYING, EnumSet.of(SUCCEEDED, RETRYING, DEAD, PENDING),
            SUCCEEDED, EnumSet.of(PENDING),
            DEAD, EnumSet.of(PENDING));

    public boolean canMoveTo(DeliveryStatus next) {
        return NEXT.get(this).contains(next);
    }

    public boolean isWaiting() {
        return this == PENDING || this == RETRYING;
    }
}
