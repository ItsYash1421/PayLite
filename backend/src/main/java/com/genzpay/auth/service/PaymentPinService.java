package com.genzpay.auth.service;

import com.genzpay.auth.api.PinStatusResponse;
import com.genzpay.auth.api.SetPinRequest;
import com.genzpay.auth.domain.PaymentPin;
import com.genzpay.auth.repository.PaymentPinRepository;
import com.genzpay.common.error.ApiException;
import com.genzpay.common.error.ErrorCode;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

@Service
public class PaymentPinService {

    private final PaymentPinRepository pins;
    private final PinHasher hasher;
    private final PinProperties properties;
    private final Clock clock;
    private final TransactionTemplate ownTransaction;

    public PaymentPinService(PaymentPinRepository pins, PinHasher hasher, PinProperties properties,
            Clock clock, PlatformTransactionManager transactionManager) {
        this.pins = pins;
        this.hasher = hasher;
        this.properties = properties;
        this.clock = clock;
        this.ownTransaction = new TransactionTemplate(transactionManager);
        this.ownTransaction.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
    }

    public PinStatusResponse status(UUID userId) {
        Instant now = clock.instant();
        return pins.findById(userId)
                .map(pin -> new PinStatusResponse(true, pin.attemptsLeft(properties.maxAttempts(), now),
                        pin.isLockedAt(now) ? pin.getLockedUntil() : null))
                .orElse(new PinStatusResponse(false, properties.maxAttempts(), null));
    }

    public PinStatusResponse set(UUID userId, SetPinRequest request) {
        if (PinRules.isWeak(request.pin())) {
            throw new ApiException(ErrorCode.WEAK_PIN);
        }
        if (pins.existsById(userId)) {
            if (request.currentPin() == null) {
                throw new ApiException(ErrorCode.INCORRECT_PIN, "Enter your current PIN to change it");
            }
            verify(userId, request.currentPin());
        }
        String hash = hasher.hash(request.pin());
        ownTransaction.executeWithoutResult(status -> {
            Instant now = clock.instant();
            pins.findByUserIdForUpdate(userId).ifPresentOrElse(
                    pin -> pin.replaceHash(hash, now),
                    () -> pins.save(PaymentPin.create(userId, hash, now)));
        });
        return status(userId);
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public Optional<ApiException> attempt(UUID userId, String pin) {
        return check(userId, pin);
    }

    public void verify(UUID userId, String pin) {
        Optional<ApiException> failure = ownTransaction.execute(status -> check(userId, pin));
        if (failure != null && failure.isPresent()) {
            throw failure.get();
        }
    }

    private Optional<ApiException> check(UUID userId, String candidate) {
        Optional<PaymentPin> stored = pins.findByUserIdForUpdate(userId);
        if (stored.isEmpty()) {
            return Optional.of(new ApiException(ErrorCode.PIN_NOT_SET));
        }
        PaymentPin pin = stored.get();
        Instant now = clock.instant();
        if (pin.isLockedAt(now)) {
            return Optional.of(locked(pin, now));
        }
        if (hasher.matches(candidate, pin.getPinHash())) {
            if (hasher.needsUpgrade(pin.getPinHash())) {
                pin.replaceHash(hasher.hash(candidate), now);
            } else {
                pin.recordSuccess(now);
            }
            return Optional.empty();
        }
        int attemptsLeft = pin.recordFailure(properties.maxAttempts(), properties.lockDuration(), now);
        if (attemptsLeft == 0) {
            return Optional.of(locked(pin, now));
        }
        return Optional.of(new ApiException(ErrorCode.INCORRECT_PIN,
                "Incorrect PIN. " + attemptsLeft + (attemptsLeft == 1 ? " attempt" : " attempts") + " left"));
    }

    private static ApiException locked(PaymentPin pin, Instant now) {
        long seconds = Duration.between(now, pin.getLockedUntil()).toSeconds();
        long minutes = Math.max(1, (seconds + 59) / 60);
        return new ApiException(ErrorCode.PIN_LOCKED,
                "Too many wrong PINs. Try again in " + minutes + (minutes == 1 ? " minute" : " minutes"));
    }
}
