package com.genzpay.payout.domain;

public enum PayoutStatus {
    PROCESSING,
    PAID;

    public boolean canMoveTo(PayoutStatus next) {
        return this == PROCESSING && next == PAID;
    }
}
