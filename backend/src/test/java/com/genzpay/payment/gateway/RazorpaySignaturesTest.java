package com.genzpay.payment.gateway;

import static org.assertj.core.api.Assertions.assertThat;

import java.nio.charset.StandardCharsets;
import java.time.Duration;
import org.junit.jupiter.api.Test;

class RazorpaySignaturesTest {

    private static final String CHECKOUT_VECTOR = "7558aa1d9cd6c9a7be5a1bdb05a22e878e4c0ee716d0118ce9b6ae198d083428";
    private static final String WEBHOOK_VECTOR = "4673dd707ef4c41b987cb7fefe1583142dc702388c93145b7814b9ad3d3c183e";
    private static final byte[] WEBHOOK_BODY = "{\"event\":\"payment.captured\"}".getBytes(StandardCharsets.UTF_8);

    private final RazorpaySignatures signatures = new RazorpaySignatures(properties("key-secret", "whsec"));

    @Test
    void checkoutSignatureMatchesTheOpensslVector() {
        assertThat(signatures.isValidCheckout("order_abc", "pay_xyz", CHECKOUT_VECTOR)).isTrue();
        assertThat(signatures.isValidCheckout("order_abc", "pay_other", CHECKOUT_VECTOR)).isFalse();
    }

    @Test
    void webhookSignatureMatchesTheOpensslVector() {
        assertThat(signatures.isValidWebhook(WEBHOOK_BODY, WEBHOOK_VECTOR)).isTrue();
        assertThat(signatures.isValidWebhook(WEBHOOK_BODY, WEBHOOK_VECTOR.toUpperCase())).isTrue();
        assertThat(signatures.isValidWebhook("{}".getBytes(StandardCharsets.UTF_8), WEBHOOK_VECTOR)).isFalse();
    }

    @Test
    void missingSecretOrSignatureNeverVerifies() {
        RazorpaySignatures unconfigured = new RazorpaySignatures(properties("", null));

        assertThat(unconfigured.isValidWebhook(WEBHOOK_BODY, WEBHOOK_VECTOR)).isFalse();
        assertThat(unconfigured.isValidCheckout("order_abc", "pay_xyz", CHECKOUT_VECTOR)).isFalse();
        assertThat(signatures.isValidWebhook(WEBHOOK_BODY, null)).isFalse();
    }

    private static GatewayProperties properties(String keySecret, String webhookSecret) {
        return new GatewayProperties(GatewayProvider.SIMULATED, new GatewayProperties.Razorpay(
                "https://api.razorpay.com", "rzp_test_key", keySecret, webhookSecret, Duration.ofSeconds(1),
                Duration.ofSeconds(1)));
    }
}
