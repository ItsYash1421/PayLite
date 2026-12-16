package com.genzpay.auth.service;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Duration;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

class PinHasherTest {

    private static final BCryptPasswordEncoder BCRYPT = new BCryptPasswordEncoder(4);
    private final PinHasher hasher = hasherWithPepper("first-pepper-that-is-at-least-32-characters");

    @Test
    void theRightPinMatchesAndAWrongOneDoesNot() {
        String stored = hasher.hash("2580");

        assertThat(stored).startsWith("hmac-sha256$").doesNotContain("2580");
        assertThat(hasher.matches("2580", stored)).isTrue();
        assertThat(hasher.matches("2581", stored)).isFalse();
        assertThat(hasher.matches(null, stored)).isFalse();
        assertThat(hasher.needsUpgrade(stored)).isFalse();
    }

    @Test
    void theSamePinIsSaltedDifferentlyEachTime() {
        assertThat(hasher.hash("2580")).isNotEqualTo(hasher.hash("2580"));
    }

    @Test
    void aHashIsUselessWithoutThePepper() {
        String stored = hasher.hash("2580");

        assertThat(hasherWithPepper("another-pepper-that-is-at-least-32-chars").matches("2580", stored)).isFalse();
    }

    @Test
    void tamperedOrMalformedHashesNeverMatch() {
        String stored = hasher.hash("2580");
        String tampered = stored.substring(0, stored.length() - 2) + (stored.endsWith("AA") ? "BB" : "AA");

        assertThat(hasher.matches("2580", tampered)).isFalse();
        assertThat(hasher.matches("2580", "hmac-sha256$not base64$!!")).isFalse();
        assertThat(hasher.matches("2580", "plain-2580")).isFalse();
        assertThat(hasher.matches("2580", "")).isFalse();
    }

    @Test
    void olderBcryptHashesStillMatchAndAskToBeUpgraded() {
        String legacy = BCRYPT.encode("2580");

        assertThat(hasher.matches("2580", legacy)).isTrue();
        assertThat(hasher.matches("2581", legacy)).isFalse();
        assertThat(hasher.needsUpgrade(legacy)).isTrue();
    }

    private static PinHasher hasherWithPepper(String pepper) {
        return new PinHasher(new PinProperties(5, Duration.ofMinutes(15), pepper), BCRYPT);
    }
}
