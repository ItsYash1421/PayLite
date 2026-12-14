package com.genzpay.payment.gateway;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

@Validated
@ConfigurationProperties("genzpay.gateway")
public record GatewayProperties(@NotNull GatewayProvider provider, @Valid @NotNull Razorpay razorpay) {

    public static final String TEST_KEY_PREFIX = "rzp_test_";

    public record Razorpay(
            @NotNull String baseUrl,
            String keyId,
            String keySecret,
            String webhookSecret,
            @NotNull Duration connectTimeout,
            @NotNull Duration readTimeout) {

        public boolean isTestMode() {
            return keyId != null && keyId.startsWith(TEST_KEY_PREFIX);
        }
    }
}
