package com.genzpay.payment;

import static com.genzpay.support.GatewaySimulator.newEventId;
import static com.genzpay.support.GatewaySimulator.newPaymentId;
import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.genzpay.support.GatewaySimulator;
import com.genzpay.support.IntegrationTest;
import com.genzpay.support.TestApi;
import com.genzpay.support.TestUsers;
import com.genzpay.webhook.api.GatewayWebhookController;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;

@IntegrationTest
class TopUpIT {

    private static final long FIVE_HUNDRED = 50_000;

    @Autowired
    private TestApi api;

    @Autowired
    private GatewaySimulator gateway;

    @Autowired
    private TestUsers users;

    @Autowired
    private TestRestTemplate rest;

    @Autowired
    private JdbcTemplate jdbc;

    private String token;
    private JsonNode topUp;
    private String orderId;
    private String paymentPath;

    @BeforeEach
    void startTopUp() throws Exception {
        token = users.customer().accessToken();
        topUp = gateway.startTopUp(token, FIVE_HUNDRED);
        orderId = topUp.at("/checkout/orderId").asText();
        paymentPath = "/api/v1/payments/" + topUp.at("/payment/id").asText();
    }

    @Test
    void topUpWaitsForTheGatewayWithCheckoutDetails() throws Exception {
        assertThat(topUp.at("/payment/status").asText()).isEqualTo("PENDING");
        assertThat(topUp.at("/payment/kind").asText()).isEqualTo("WALLET_TOP_UP");
        assertThat(topUp.at("/checkout/provider").asText()).isEqualTo("simulated");
        assertThat(topUp.at("/checkout/keyId").asText()).isEqualTo("rzp_test_genzpay");
        assertThat(orderId).startsWith("order_sim_");
        assertThat(api.walletBalance(token)).isZero();
    }

    @Test
    void capturedWebhookCreditsTheWalletExactlyOnce() throws Exception {
        String gatewayPaymentId = newPaymentId();
        String payload = gateway.captured(orderId, gatewayPaymentId, FIVE_HUNDRED);
        String eventId = newEventId();

        gateway.deliver(payload, eventId).andExpect(status().isOk()).andExpect(jsonPath("$.outcome").value("APPLIED"));
        gateway.deliver(payload, eventId).andExpect(status().isOk())
                .andExpect(jsonPath("$.outcome").value("DUPLICATE"));
        gateway.deliver(payload, newEventId()).andExpect(status().isOk());

        assertThat(api.walletBalance(token)).isEqualTo(FIVE_HUNDRED);
        api.get(paymentPath, token)
                .andExpect(jsonPath("$.payment.status").value("SUCCEEDED"))
                .andExpect(jsonPath("$.payment.gatewayPaymentId").value(gatewayPaymentId))
                .andExpect(jsonPath("$.timeline[*].toStatus").value(
                        contains("CREATED", "PENDING", "SUCCEEDED")));
    }

    @Test
    void parallelDuplicateWebhooksCreditTheWalletOnce() throws Exception {
        String payload = gateway.captured(orderId, newPaymentId(), FIVE_HUNDRED);
        String signature = gateway.sign(payload);
        int deliveries = 12;
        ExecutorService pool = Executors.newFixedThreadPool(deliveries);
        CountDownLatch start = new CountDownLatch(1);
        List<Future<Integer>> results = new ArrayList<>();
        for (int i = 0; i < deliveries; i++) {
            String eventId = i % 2 == 0 ? "evt_shared_" + orderId : newEventId();
            results.add(pool.submit(() -> {
                HttpHeaders headers = new HttpHeaders();
                headers.setContentType(MediaType.APPLICATION_JSON);
                headers.set(GatewayWebhookController.RAZORPAY_SIGNATURE_HEADER, signature);
                headers.set(GatewayWebhookController.RAZORPAY_EVENT_ID_HEADER, eventId);
                start.await();
                return rest.postForEntity(GatewaySimulator.WEBHOOK_PATH, new HttpEntity<>(payload, headers),
                        String.class).getStatusCode().value();
            }));
        }
        start.countDown();
        List<Integer> statuses = new ArrayList<>();
        for (Future<Integer> result : results) {
            statuses.add(result.get());
        }
        pool.shutdown();

        assertThat(api.walletBalance(token)).isEqualTo(FIVE_HUNDRED);
        assertThat(statuses).contains(200);
        assertThat(postingsSum()).isZero();
    }

    @Test
    void badSignatureIsRejectedAndChangesNothing() throws Exception {
        String payload = gateway.captured(orderId, newPaymentId(), FIVE_HUNDRED);
        String eventId = newEventId();

        gateway.deliverSigned(payload, eventId, "deadbeef")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_GATEWAY_SIGNATURE"));

        assertThat(api.walletBalance(token)).isZero();
        assertThat(jdbc.queryForObject("select count(*) from gateway_events where id = ?", Integer.class, eventId))
                .isZero();
    }

    @Test
    void checkoutConfirmWithAValidSignatureCreditsTheWallet() throws Exception {
        String gatewayPaymentId = newPaymentId();
        Map<String, String> confirm = Map.of(
                "razorpayOrderId", orderId,
                "razorpayPaymentId", gatewayPaymentId,
                "razorpaySignature", gateway.checkoutSignature(orderId, gatewayPaymentId));

        api.post(confirmPath(), token, confirm)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("SUCCEEDED"));
        gateway.deliver(gateway.captured(orderId, gatewayPaymentId, FIVE_HUNDRED), newEventId())
                .andExpect(status().isOk());

        assertThat(api.walletBalance(token)).isEqualTo(FIVE_HUNDRED);
    }

    @Test
    void checkoutConfirmWithAForgedSignatureIsRejected() throws Exception {
        Map<String, String> confirm = Map.of(
                "razorpayOrderId", orderId,
                "razorpayPaymentId", newPaymentId(),
                "razorpaySignature", gateway.checkoutSignature(orderId, "pay_someone_else"));

        api.post(confirmPath(), token, confirm)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_GATEWAY_SIGNATURE"));
        assertThat(api.walletBalance(token)).isZero();
    }

    @Test
    void anotherCustomerCannotConfirmThisTopUp() throws Exception {
        String gatewayPaymentId = newPaymentId();
        Map<String, String> confirm = Map.of(
                "razorpayOrderId", orderId,
                "razorpayPaymentId", gatewayPaymentId,
                "razorpaySignature", gateway.checkoutSignature(orderId, gatewayPaymentId));

        api.post(confirmPath(), users.customer().accessToken(), confirm).andExpect(status().isNotFound());
    }

    @Test
    void failedPaymentCanStillBeRescuedByALateCapture() throws Exception {
        gateway.deliver(gateway.failed(orderId, newPaymentId()), newEventId()).andExpect(status().isOk());
        api.get(paymentPath, token)
                .andExpect(jsonPath("$.payment.status").value("FAILED"))
                .andExpect(jsonPath("$.payment.failureCode").value("BAD_REQUEST_ERROR"));

        gateway.deliver(gateway.captured(orderId, newPaymentId(), FIVE_HUNDRED), newEventId())
                .andExpect(status().isOk());

        api.get(paymentPath, token).andExpect(jsonPath("$.payment.status").value("SUCCEEDED"));
        assertThat(api.walletBalance(token)).isEqualTo(FIVE_HUNDRED);
    }

    @Test
    void captureForTheWrongAmountIsNotedButNotCredited() throws Exception {
        gateway.deliver(gateway.captured(orderId, newPaymentId(), FIVE_HUNDRED - 1), newEventId())
                .andExpect(status().isOk());

        assertThat(api.walletBalance(token)).isZero();
        api.get(paymentPath, token)
                .andExpect(jsonPath("$.payment.status").value("PENDING"))
                .andExpect(jsonPath("$.timeline[-1].type").value("NOTE"));
    }

    @Test
    void webhookForAnUnknownOrderIsAcknowledged() throws Exception {
        gateway.deliver(gateway.captured("order_unknown", newPaymentId(), 100), newEventId())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.outcome").value("UNKNOWN_ORDER"));
    }

    @Test
    void topUpAboveTheLimitIsRejected() throws Exception {
        api.post("/api/v1/wallet/top-ups", token, Map.of("amountPaise", 10_000_001))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"));
    }

    private String confirmPath() {
        return "/api/v1/wallet/top-ups/" + topUp.at("/payment/id").asText() + "/confirm";
    }

    private Long postingsSum() {
        return jdbc.queryForObject("select coalesce(sum(amount_paise), 0) from postings", Long.class);
    }
}
