package com.genzpay.payment.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.genzpay.common.error.ApiException;
import com.genzpay.common.money.Money;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class PaymentPolicyTest {

    private final PaymentPolicy policy = new PaymentPolicy(new PaymentProperties(200, 10_000_000));

    @ParameterizedTest
    @CsvSource({"10000, 200", "149, 2", "49, 0", "1, 0", "10000000, 200000"})
    void feeIsTwoPercentRoundedDownToThePaisa(long amount, long expectedFee) {
        assertThat(policy.merchantFeeFor(Money.ofPaise(amount))).isEqualTo(Money.ofPaise(expectedFee));
    }

    @Test
    void zeroFeeConfigurationChargesNothing() {
        PaymentPolicy free = new PaymentPolicy(new PaymentProperties(0, 100));

        assertThat(free.merchantFeeFor(Money.ofPaise(99))).isEqualTo(Money.ZERO);
    }

    @Test
    void amountsOutsideTheLimitAreRejected() {
        assertThat(policy.requireAllowedAmount(10_000_000)).isEqualTo(Money.ofRupees(100_000));
        assertThatThrownBy(() -> policy.requireAllowedAmount(10_000_001)).isInstanceOf(ApiException.class);
        assertThatThrownBy(() -> policy.requireAllowedAmount(0)).isInstanceOf(ApiException.class);
    }
}
