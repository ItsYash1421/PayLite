package com.genzpay.common.idempotency;

import static org.assertj.core.api.Assertions.assertThat;

import com.genzpay.support.IntegrationTest;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

@IntegrationTest
class IdempotencyClaimIT {

    private static final Duration TTL = Duration.ofHours(24);
    private static final Duration IN_PROGRESS_TIMEOUT = Duration.ofSeconds(60);

    @Autowired
    private IdempotencyRepository repository;

    private final String owner = "claim-" + UUID.randomUUID();
    private final Instant start = Instant.now().truncatedTo(ChronoUnit.MILLIS);

    @Test
    void aFreshKeyIsClaimedOnceAndALiveOneIsNotTakenOver() {
        assertThat(claim("key", "hash-a", start)).isTrue();
        assertThat(claim("key", "hash-a", start.plusSeconds(5))).isFalse();

        repository.complete(owner, "key", response("first"));
        assertThat(claim("key", "hash-a", start.plusSeconds(120))).isFalse();
        assertThat(repository.find(owner, "key")).get()
                .satisfies(record -> assertThat(record.status()).isEqualTo(IdempotencyStatus.COMPLETED));
    }

    @Test
    void aRequestThatDiedMidwayCanBeRetriedAfterTheTimeout() {
        assertThat(claim("key", "hash-a", start)).isTrue();

        assertThat(claim("key", "hash-b", start.plus(IN_PROGRESS_TIMEOUT).plusSeconds(1))).isTrue();
        assertThat(repository.find(owner, "key")).get().satisfies(record -> {
            assertThat(record.requestHash()).isEqualTo("hash-b");
            assertThat(record.status()).isEqualTo(IdempotencyStatus.IN_PROGRESS);
        });
    }

    @Test
    void anExpiredAnswerIsForgottenAndTheKeyStartsAgain() {
        assertThat(claim("key", "hash-a", start)).isTrue();
        repository.complete(owner, "key", response("first"));

        assertThat(claim("key", "hash-b", start.plus(TTL).plusSeconds(1))).isTrue();
        assertThat(repository.find(owner, "key")).get().satisfies(record -> {
            assertThat(record.requestHash()).isEqualTo("hash-b");
            assertThat(record.status()).isEqualTo(IdempotencyStatus.IN_PROGRESS);
            assertThat(record.response().body()).isNull();
        });
    }

    private boolean claim(String key, String requestHash, Instant now) {
        return repository.tryClaim(owner, key, requestHash, now, now.plus(TTL), now.minus(IN_PROGRESS_TIMEOUT));
    }

    private static StoredResponse response(String body) {
        return new StoredResponse(201, "application/json", body.getBytes(StandardCharsets.UTF_8));
    }
}
