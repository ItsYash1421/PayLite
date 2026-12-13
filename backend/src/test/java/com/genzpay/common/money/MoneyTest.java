package com.genzpay.common.money;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class MoneyTest {

    @Test
    void rupeesConvertToPaise() {
        assertThat(Money.ofRupees(1_000).paise()).isEqualTo(100_000);
    }

    @Test
    void arithmeticStaysInPaise() {
        Money total = Money.ofPaise(150).plus(Money.ofPaise(275)).minus(Money.ofPaise(25));

        assertThat(total).isEqualTo(Money.ofPaise(400));
        assertThat(total.negate()).isEqualTo(Money.ofPaise(-400));
    }

    @Test
    void overflowIsRejectedInsteadOfWrapping() {
        assertThatThrownBy(() -> Money.ofPaise(Long.MAX_VALUE).plus(Money.ofPaise(1)))
                .isInstanceOf(ArithmeticException.class);
        assertThatThrownBy(() -> Money.ofRupees(Long.MAX_VALUE)).isInstanceOf(ArithmeticException.class);
    }

    @Test
    void signChecks() {
        assertThat(Money.ZERO.isZero()).isTrue();
        assertThat(Money.ofPaise(1).isPositive()).isTrue();
        assertThat(Money.ofPaise(-1).isNegative()).isTrue();
        assertThat(Money.ofPaise(5).isLessThan(Money.ofPaise(6))).isTrue();
    }

    @ParameterizedTest
    @CsvSource({
            "0, ₹0.00",
            "5, ₹0.05",
            "99999, ₹999.99",
            "100000, '₹1,000.00'",
            "10000000, '₹1,00,000.00'",
            "1234567890, '₹1,23,45,678.90'",
            "-250050, '-₹2,500.50'"
    })
    void displaysWithIndianGrouping(long paise, String expected) {
        assertThat(Money.ofPaise(paise).display()).isEqualTo(expected);
    }
}
