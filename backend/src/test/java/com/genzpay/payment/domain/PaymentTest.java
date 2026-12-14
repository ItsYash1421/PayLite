package com.genzpay.payment.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.tuple;

import com.genzpay.common.error.ApiException;
import com.genzpay.common.error.ErrorCode;
import com.genzpay.common.money.Money;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class PaymentTest {

    private final UUID customer = UUID.randomUUID();
    private final UUID merchant = UUID.randomUUID();

    @Test
    void everyStatusChangeIsRecordedOnTheTimeline() {
        Payment payment = paid(Money.ofRupees(100));
        payment.refund(Money.ofRupees(40), "Item missing");
        payment.refund(Money.ofRupees(60), null);

        assertThat(payment.getStatus()).isEqualTo(PaymentStatus.REFUNDED);
        assertThat(payment.getEvents())
                .extracting(PaymentEvent::getSequence, PaymentEvent::getToStatus, PaymentEvent::getAmountPaise)
                .containsExactly(
                        tuple(1, PaymentStatus.CREATED, 10_000L),
                        tuple(2, PaymentStatus.SUCCEEDED, null),
                        tuple(3, PaymentStatus.PARTIALLY_REFUNDED, 4_000L),
                        tuple(4, PaymentStatus.REFUNDED, 6_000L));
    }

    @Test
    void refundCannotExceedWhatIsLeft() {
        Payment payment = paid(Money.ofRupees(100));
        payment.refund(Money.ofRupees(70), null);

        assertRejected(() -> payment.refund(Money.ofRupees(31), null), ErrorCode.REFUND_EXCEEDS_PAYMENT);
        assertThat(payment.refundable()).isEqualTo(Money.ofRupees(30));
    }

    @Test
    void refundsReverseTheFeeInProportionAndTheLastOneTakesTheRemainder() {
        Payment payment = Payment.merchantPayment(customer, merchant, Money.ofPaise(1_000), Money.ofPaise(20), null);
        payment.succeed("Paid from wallet");

        Money first = payment.refund(Money.ofPaise(333), null);
        Money second = payment.refund(Money.ofPaise(333), null);
        Money last = payment.refund(Money.ofPaise(334), null);

        assertThat(first).isEqualTo(Money.ofPaise(6));
        assertThat(second).isEqualTo(Money.ofPaise(6));
        assertThat(last).isEqualTo(Money.ofPaise(8));
        assertThat(payment.feeRefunded()).isEqualTo(payment.fee());
    }

    @Test
    void unsettledPaymentCannotBeRefunded() {
        Payment payment = Payment.merchantPayment(customer, merchant, Money.ofRupees(10), Money.ZERO, null);

        assertRejected(() -> payment.refund(Money.ofRupees(1), null), ErrorCode.INVALID_PAYMENT_STATE);
        assertThat(payment.refundable()).isEqualTo(Money.ZERO);
    }

    @Test
    void illegalTransitionIsRejectedAndLeavesTheStatusAlone() {
        Payment payment = paid(Money.ofRupees(10));

        assertRejected(() -> payment.fail("LATE", "Too late"), ErrorCode.INVALID_PAYMENT_STATE);
        assertThat(payment.getStatus()).isEqualTo(PaymentStatus.SUCCEEDED);
        assertThat(payment.getFailureCode()).isNull();
    }

    @Test
    void topUpGoesThroughPendingAndMayBeRescuedByALateCapture() {
        Payment topUp = Payment.walletTopUp(customer, Money.ofRupees(500), "simulated");
        topUp.attachGatewayOrder("order_1");
        topUp.fail("BAD_REQUEST_ERROR", "Card declined");
        topUp.captureByGateway("pay_2", "Captured on retry");

        assertThat(topUp.getStatus()).isEqualTo(PaymentStatus.SUCCEEDED);
        assertThat(topUp.getGatewayPaymentId()).isEqualTo("pay_2");
        assertThat(topUp.getFailureCode()).isNull();
        assertThat(topUp.getEvents()).extracting(PaymentEvent::getToStatus).containsExactly(
                PaymentStatus.CREATED, PaymentStatus.PENDING, PaymentStatus.FAILED, PaymentStatus.SUCCEEDED);
    }

    @Test
    void zeroAmountIsRejected() {
        assertRejected(() -> Payment.walletTopUp(customer, Money.ZERO, "simulated"), ErrorCode.VALIDATION_FAILED);
    }

    private Payment paid(Money amount) {
        Payment payment = Payment.merchantPayment(customer, merchant, amount, Money.ZERO, "Chai");
        payment.succeed("Paid from wallet");
        return payment;
    }

    private static void assertRejected(Runnable action, ErrorCode code) {
        assertThatThrownBy(action::run)
                .isInstanceOf(ApiException.class)
                .satisfies(ex -> assertThat(((ApiException) ex).code()).isEqualTo(code));
    }
}
