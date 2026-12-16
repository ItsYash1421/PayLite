package com.genzpay.account.domain;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class AccountTypeTest {

    @Test
    void creditNormalAccountsGrowOnCredits() {
        assertThat(AccountType.CUSTOMER_WALLET.balanceFromSignedPaise(-500)).isEqualTo(500);
        assertThat(AccountType.MERCHANT_SETTLEMENT.balanceFromSignedPaise(200)).isEqualTo(-200);
        assertThat(AccountType.FEES.balanceFromSignedPaise(-30)).isEqualTo(30);
    }

    @Test
    void debitNormalAccountsGrowOnDebits() {
        assertThat(AccountType.GATEWAY_CLEARING.balanceFromSignedPaise(500)).isEqualTo(500);
    }

    @Test
    void onlySystemAccountsMayGoNegative() {
        assertThat(AccountType.CUSTOMER_WALLET.negativeAllowed()).isFalse();
        assertThat(AccountType.MERCHANT_SETTLEMENT.negativeAllowed()).isFalse();
        assertThat(AccountType.GATEWAY_CLEARING.negativeAllowed()).isTrue();
        assertThat(AccountType.FEES.negativeAllowed()).isTrue();
        assertThat(AccountType.PAYOUT_CLEARING.negativeAllowed()).isTrue();
        assertThat(AccountType.PAYOUT_CLEARING.isSystem()).isTrue();
    }
}
