package com.genzpay.payment.gateway;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.header;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.jsonPath;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withServerError;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

import com.genzpay.common.error.ApiException;
import com.genzpay.common.error.ErrorCode;
import com.genzpay.common.money.Money;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Base64;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

class RazorpayGatewayTest {

    private static final GatewayProperties.Razorpay PROPERTIES = new GatewayProperties.Razorpay(
            "https://api.razorpay.test", "rzp_test_key", "key-secret", "whsec", Duration.ofSeconds(1),
            Duration.ofSeconds(1));

    private MockRestServiceServer server;
    private RazorpayGateway gateway;

    @BeforeEach
    void setUp() {
        RestClient.Builder builder = RestClient.builder();
        server = MockRestServiceServer.bindTo(builder).build();
        gateway = new RazorpayGateway(RazorpayGateway.client(builder, PROPERTIES), PROPERTIES.keyId());
    }

    @Test
    void createsAnOrderWithBasicAuthAndPaiseAmount() {
        UUID paymentId = UUID.randomUUID();
        String basic = Base64.getEncoder().encodeToString("rzp_test_key:key-secret".getBytes(StandardCharsets.UTF_8));
        server.expect(requestTo("https://api.razorpay.test/v1/orders"))
                .andExpect(method(HttpMethod.POST))
                .andExpect(header(HttpHeaders.AUTHORIZATION, "Basic " + basic))
                .andExpect(jsonPath("$.amount").value(50_000))
                .andExpect(jsonPath("$.currency").value("INR"))
                .andExpect(jsonPath("$.receipt").value(paymentId.toString()))
                .andRespond(withSuccess("{\"id\":\"order_Razor123\",\"status\":\"created\",\"amount\":50000}",
                        MediaType.APPLICATION_JSON));

        GatewayOrder order = gateway.createOrder(paymentId, Money.ofRupees(500));

        assertThat(order.orderId()).isEqualTo("order_Razor123");
        server.verify();
    }

    @Test
    void capturedPaymentIsReturnedWithoutAnotherCapture() {
        server.expect(requestTo("https://api.razorpay.test/v1/payments/pay_1"))
                .andExpect(method(HttpMethod.GET))
                .andRespond(withSuccess(payment("captured"), MediaType.APPLICATION_JSON));

        GatewayPayment payment = gateway.captureIfAuthorized("pay_1", Money.ofRupees(500));

        assertThat(payment.isCaptured()).isTrue();
        assertThat(payment.orderId()).isEqualTo("order_1");
        assertThat(payment.amount()).isEqualTo(Money.ofRupees(500));
        server.verify();
    }

    @Test
    void authorizedPaymentIsCapturedForTheExpectedAmount() {
        server.expect(requestTo("https://api.razorpay.test/v1/payments/pay_1"))
                .andRespond(withSuccess(payment("authorized"), MediaType.APPLICATION_JSON));
        server.expect(requestTo("https://api.razorpay.test/v1/payments/pay_1/capture"))
                .andExpect(method(HttpMethod.POST))
                .andExpect(jsonPath("$.amount").value(50_000))
                .andExpect(jsonPath("$.currency").value("INR"))
                .andRespond(withSuccess(payment("captured"), MediaType.APPLICATION_JSON));

        assertThat(gateway.captureIfAuthorized("pay_1", Money.ofRupees(500)).isCaptured()).isTrue();
        server.verify();
    }

    @Test
    void failedPaymentIsReportedAsIs() {
        server.expect(requestTo("https://api.razorpay.test/v1/payments/pay_1"))
                .andRespond(withSuccess(payment("failed"), MediaType.APPLICATION_JSON));

        assertThat(gateway.captureIfAuthorized("pay_1", Money.ofRupees(500)).isCaptured()).isFalse();
    }

    @Test
    void gatewayErrorBecomesGatewayUnavailable() {
        server.expect(requestTo("https://api.razorpay.test/v1/orders")).andRespond(withServerError());

        assertThatThrownBy(() -> gateway.createOrder(UUID.randomUUID(), Money.ofRupees(1)))
                .isInstanceOf(ApiException.class)
                .satisfies(ex -> assertThat(((ApiException) ex).code()).isEqualTo(ErrorCode.GATEWAY_UNAVAILABLE));
    }

    private static String payment(String status) {
        return """
                {"id":"pay_1","entity":"payment","amount":50000,"currency":"INR","status":"%s","order_id":"order_1"}
                """.formatted(status);
    }
}
