package com.genzpay.merchant.domain;

import java.util.EnumSet;
import java.util.Map;
import java.util.Set;

public enum MerchantStatus {
    PENDING_KYC,
    UNDER_REVIEW,
    ACTIVE,
    REJECTED,
    SUSPENDED;

    private static final Map<MerchantStatus, Set<MerchantStatus>> NEXT = Map.of(
            PENDING_KYC, EnumSet.of(UNDER_REVIEW),
            UNDER_REVIEW, EnumSet.of(ACTIVE, REJECTED),
            REJECTED, EnumSet.of(UNDER_REVIEW),
            ACTIVE, EnumSet.of(SUSPENDED),
            SUSPENDED, EnumSet.of(ACTIVE));

    public boolean canMoveTo(MerchantStatus next) {
        return NEXT.get(this).contains(next);
    }
}
