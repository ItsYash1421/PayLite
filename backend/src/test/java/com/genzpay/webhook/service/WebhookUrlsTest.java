package com.genzpay.webhook.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.genzpay.common.error.ApiException;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.junit.jupiter.api.Test;

class WebhookUrlsTest {

    @Test
    void acceptsPublicHttpsUrls() {
        assertThat(WebhookUrls.check("https://shop.example.com/genzpay/hooks", false))
                .isEqualTo("https://shop.example.com/genzpay/hooks");
    }

    @ParameterizedTest
    @ValueSource(strings = {
        "http://shop.example.com/hooks",
        "https://localhost/hooks",
        "https://127.0.0.1/hooks",
        "https://10.1.2.3/hooks",
        "https://192.168.1.10/hooks",
        "https://172.20.0.5/hooks",
        "https://169.254.169.254/latest",
        "https://[::1]/hooks",
        "https://printer.local/hooks",
        "https://user:pass@shop.example.com/hooks",
        "ftp://shop.example.com/hooks",
        "shop.example.com/hooks",
        "not a url"
    })
    void rejectsUnsafeOrBrokenUrls(String url) {
        assertThatThrownBy(() -> WebhookUrls.check(url, false)).isInstanceOf(ApiException.class);
    }

    @Test
    void allowsLocalHttpOnlyWhenPrivateUrlsAreAllowed() {
        assertThat(WebhookUrls.check("http://127.0.0.1:9000/hooks", true)).isEqualTo("http://127.0.0.1:9000/hooks");
        assertThatThrownBy(() -> WebhookUrls.check("ftp://127.0.0.1/hooks", true)).isInstanceOf(ApiException.class);
    }

    @Test
    void signsTheTimestampAndBodyTogether() {
        String header = WebhookSigner.signatureHeader("whsec_test", 1_700_000_000L, "{\"a\":1}");
        assertThat(header).startsWith("t=1700000000,v1=").hasSize("t=1700000000,v1=".length() + 64);
        assertThat(header).isNotEqualTo(WebhookSigner.signatureHeader("whsec_test", 1_700_000_001L, "{\"a\":1}"));
    }
}
