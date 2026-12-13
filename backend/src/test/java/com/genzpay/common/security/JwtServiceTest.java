package com.genzpay.common.security;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class JwtServiceTest {

    private static final String SECRET = "test-secret-that-is-long-enough-for-hs256";
    private static final Instant NOW = Instant.parse("2026-01-01T10:00:00Z");

    private final JwtProperties properties = new JwtProperties(SECRET, Duration.ofMinutes(30), "genzpay");

    @Test
    void issuedTokenVerifiesBackToTheSameUser() {
        JwtService service = new JwtService(properties, Clock.fixed(NOW, ZoneOffset.UTC));
        AuthenticatedUser user = new AuthenticatedUser(UUID.randomUUID(), "a@genzpay.dev", Role.MERCHANT_ADMIN,
                UUID.randomUUID());

        IssuedToken token = service.issue(user);

        assertThat(token.expiresAt()).isEqualTo(NOW.plus(Duration.ofMinutes(30)));
        assertThat(service.verify(token.value())).contains(user);
    }

    @Test
    void expiredTokenIsRejected() {
        JwtService issuer = new JwtService(properties, Clock.fixed(NOW, ZoneOffset.UTC));
        JwtService later = new JwtService(properties, Clock.fixed(NOW.plus(Duration.ofHours(1)), ZoneOffset.UTC));
        IssuedToken token = issuer.issue(new AuthenticatedUser(UUID.randomUUID(), "b@genzpay.dev", Role.CUSTOMER,
                null));

        assertThat(later.verify(token.value())).isEmpty();
    }

    @Test
    void tokenSignedWithAnotherSecretIsRejected() {
        JwtService other = new JwtService(new JwtProperties("another-secret-that-is-long-enough-too", Duration.ofMinutes(30),
                "genzpay"), Clock.fixed(NOW, ZoneOffset.UTC));
        IssuedToken token = other.issue(new AuthenticatedUser(UUID.randomUUID(), "c@genzpay.dev", Role.CUSTOMER, null));

        assertThat(new JwtService(properties, Clock.fixed(NOW, ZoneOffset.UTC)).verify(token.value())).isEmpty();
    }

    @Test
    void garbageIsRejected() {
        assertThat(new JwtService(properties, Clock.systemUTC()).verify("not-a-jwt")).isEmpty();
    }
}
