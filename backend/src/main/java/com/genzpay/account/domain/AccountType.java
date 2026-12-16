package com.genzpay.account.domain;

public enum AccountType {
    CUSTOMER_WALLET(NormalBalance.CREDIT, false),
    MERCHANT_SETTLEMENT(NormalBalance.CREDIT, false),
    GATEWAY_CLEARING(NormalBalance.DEBIT, true),
    FEES(NormalBalance.CREDIT, true),
    PAYOUT_CLEARING(NormalBalance.CREDIT, true),
    REWARDS(NormalBalance.DEBIT, true);

    private final NormalBalance normalBalance;
    private final boolean negativeAllowed;

    AccountType(NormalBalance normalBalance, boolean negativeAllowed) {
        this.normalBalance = normalBalance;
        this.negativeAllowed = negativeAllowed;
    }

    public NormalBalance normalBalance() {
        return normalBalance;
    }

    public boolean negativeAllowed() {
        return negativeAllowed;
    }

    public long balanceFromSignedPaise(long debitPositivePaise) {
        return normalBalance == NormalBalance.DEBIT ? debitPositivePaise : Math.negateExact(debitPositivePaise);
    }

    public boolean isSystem() {
        return this == GATEWAY_CLEARING || this == FEES || this == PAYOUT_CLEARING || this == REWARDS;
    }
}
