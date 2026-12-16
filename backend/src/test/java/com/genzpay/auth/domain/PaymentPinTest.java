package com.genzpay.auth.domain;

import static org.assertj.core.api.Assertions.assertThat;

import com.genzpay.auth.service.PinRules;
import java.time.Duration;
import java.time.Instant;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class PaymentPinTest {

    private static final Instant NOW = Instant.parse("2026-12-16T10:00:00Z");
    private static final Duration LOCK = Duration.ofMinutes(15);

    @Test
    void locksOnTheLastAllowedFailureAndUnlocksWhenTheTimePasses() {
        PaymentPin pin = PaymentPin.create(UUID.randomUUID(), "hash", NOW);
        assertThat(pin.recordFailure(3, LOCK, NOW)).isEqualTo(2);
        assertThat(pin.recordFailure(3, LOCK, NOW)).isEqualTo(1);
        assertThat(pin.recordFailure(3, LOCK, NOW)).isZero();
        assertThat(pin.isLockedAt(NOW.plus(LOCK).minusSeconds(1))).isTrue();
        assertThat(pin.isLockedAt(NOW.plus(LOCK))).isFalse();
        assertThat(pin.attemptsLeft(3, NOW.plus(LOCK))).isEqualTo(3);
        assertThat(pin.recordFailure(3, LOCK, NOW.plus(LOCK))).isEqualTo(2);
    }

    @Test
    void successOrANewPinClearsFailures() {
        PaymentPin pin = PaymentPin.create(UUID.randomUUID(), "hash", NOW);
        pin.recordFailure(5, LOCK, NOW);
        pin.recordSuccess(NOW);
        assertThat(pin.attemptsLeft(5, NOW)).isEqualTo(5);
        pin.recordFailure(1, LOCK, NOW);
        pin.replaceHash("new", NOW);
        assertThat(pin.isLockedAt(NOW)).isFalse();
        assertThat(pin.getPinHash()).isEqualTo("new");
    }

    @Test
    void repeatedAndSequentialPinsAreWeak() {
        assertThat(PinRules.isWeak("0000")).isTrue();
        assertThat(PinRules.isWeak("3456")).isTrue();
        assertThat(PinRules.isWeak("6543")).isTrue();
        assertThat(PinRules.isWeak("2580")).isFalse();
        assertThat(PinRules.isWeak("1357")).isFalse();
        assertThat(PinRules.isWeak("9012")).isFalse();
    }
}
