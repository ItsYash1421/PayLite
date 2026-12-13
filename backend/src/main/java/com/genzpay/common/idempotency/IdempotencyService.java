package com.genzpay.common.idempotency;

import com.genzpay.common.error.ApiException;
import com.genzpay.common.error.ErrorCode;
import java.time.Clock;
import java.time.Instant;
import java.util.Optional;
import org.springframework.stereotype.Service;

@Service
public class IdempotencyService {

    private final IdempotencyRepository repository;
    private final IdempotencyProperties properties;
    private final Clock clock;

    public IdempotencyService(IdempotencyRepository repository, IdempotencyProperties properties, Clock clock) {
        this.repository = repository;
        this.properties = properties;
        this.clock = clock;
    }

    public Optional<StoredResponse> begin(String owner, String key, String requestHash) {
        Instant now = clock.instant();
        repository.deleteStale(owner, key, now, now.minus(properties.inProgressTimeout()));
        if (repository.tryClaim(owner, key, requestHash, now, now.plus(properties.ttl()))) {
            return Optional.empty();
        }
        IdempotencyRecord existing = repository.find(owner, key)
                .orElseThrow(() -> new ApiException(ErrorCode.IDEMPOTENCY_IN_PROGRESS));
        if (!existing.requestHash().equals(requestHash)) {
            throw new ApiException(ErrorCode.IDEMPOTENCY_KEY_REUSED);
        }
        if (existing.status() == IdempotencyStatus.IN_PROGRESS) {
            throw new ApiException(ErrorCode.IDEMPOTENCY_IN_PROGRESS);
        }
        return Optional.of(existing.response());
    }

    public void complete(String owner, String key, StoredResponse response) {
        repository.complete(owner, key, response);
    }

    public void release(String owner, String key) {
        repository.release(owner, key);
    }
}
