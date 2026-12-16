package com.genzpay.reconciliation.domain;

public record CheckCounts(int payments, int refunds, int payouts, int journals, int gatewayChecked,
        int gatewaySkipped) {
}
