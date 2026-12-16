package com.genzpay.statement.domain;

import com.genzpay.ledger.domain.JournalType;

public enum StatementEntryKind {
    MONEY_ADDED("Money added"),
    PAYMENT("Payment"),
    REFUND("Refund"),
    COINS_REDEEMED("Coins redeemed"),
    ADJUSTMENT("Adjustment");

    private final String label;

    StatementEntryKind(String label) {
        this.label = label;
    }

    public String label() {
        return label;
    }

    public String title(String counterparty) {
        return switch (this) {
            case MONEY_ADDED -> "Added to wallet";
            case PAYMENT -> counterparty == null ? "Paid a shop" : "Paid " + counterparty;
            case REFUND -> counterparty == null ? "Refund" : "Refund from " + counterparty;
            case COINS_REDEEMED -> "Coins turned into wallet money";
            case ADJUSTMENT -> "Balance adjustment";
        };
    }

    public static StatementEntryKind of(JournalType type) {
        return switch (type) {
            case WALLET_TOP_UP -> MONEY_ADDED;
            case WALLET_PAYMENT -> PAYMENT;
            case REFUND -> REFUND;
            case REWARD_REDEMPTION -> COINS_REDEEMED;
            default -> ADJUSTMENT;
        };
    }
}
