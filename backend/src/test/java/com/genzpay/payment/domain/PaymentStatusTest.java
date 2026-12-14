package com.genzpay.payment.domain;

import static com.genzpay.payment.domain.PaymentStatus.CREATED;
import static com.genzpay.payment.domain.PaymentStatus.FAILED;
import static com.genzpay.payment.domain.PaymentStatus.PARTIALLY_REFUNDED;
import static com.genzpay.payment.domain.PaymentStatus.PENDING;
import static com.genzpay.payment.domain.PaymentStatus.REFUNDED;
import static com.genzpay.payment.domain.PaymentStatus.SUCCEEDED;
import static org.assertj.core.api.Assertions.assertThat;

import java.util.EnumSet;
import java.util.Set;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;

class PaymentStatusTest {

    @ParameterizedTest
    @EnumSource(PaymentStatus.class)
    void onlyListedTransitionsAreAllowed(PaymentStatus from) {
        Set<PaymentStatus> allowed = switch (from) {
            case CREATED -> EnumSet.of(PENDING, SUCCEEDED, FAILED);
            case PENDING -> EnumSet.of(SUCCEEDED, FAILED);
            case FAILED -> EnumSet.of(SUCCEEDED);
            case SUCCEEDED -> EnumSet.of(PARTIALLY_REFUNDED, REFUNDED);
            case PARTIALLY_REFUNDED -> EnumSet.of(PARTIALLY_REFUNDED, REFUNDED);
            case REFUNDED -> EnumSet.noneOf(PaymentStatus.class);
        };
        for (PaymentStatus to : PaymentStatus.values()) {
            assertThat(from.canMoveTo(to)).as("%s -> %s", from, to).isEqualTo(allowed.contains(to));
        }
    }

    @ParameterizedTest
    @EnumSource(PaymentStatus.class)
    void onlySettledPaymentsAreRefundable(PaymentStatus status) {
        assertThat(status.isRefundable()).isEqualTo(status == SUCCEEDED || status == PARTIALLY_REFUNDED);
        assertThat(CREATED.isRefundable()).isFalse();
    }
}
