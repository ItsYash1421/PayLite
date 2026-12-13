package com.genzpay.common.idempotency;

import jakarta.validation.constraints.NotNull;
import java.time.Duration;
import java.util.Set;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

@Validated
@ConfigurationProperties("genzpay.idempotency")
public record IdempotencyProperties(@NotNull Duration ttl, @NotNull Duration inProgressTimeout,
        Set<String> exemptPaths) {

    public IdempotencyProperties {
        exemptPaths = exemptPaths == null ? Set.of() : Set.copyOf(exemptPaths);
    }
}
