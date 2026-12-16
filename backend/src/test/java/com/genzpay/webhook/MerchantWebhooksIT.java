package com.genzpay.webhook;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.genzpay.auth.api.AuthResponse;
import com.genzpay.common.events.WebhookEvent;
import com.genzpay.common.events.WebhookEventType;
import com.genzpay.payout.service.PayoutSettler;
import com.genzpay.support.GatewaySimulator;
import com.genzpay.support.IntegrationTest;
import com.genzpay.support.TestApi;
import com.genzpay.support.TestUsers;
import com.genzpay.support.WebhookReceiver;
import com.genzpay.webhook.service.WebhookDispatcher;
import java.net.ServerSocket;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Arrays;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.CountDownLatch;
import java.util.stream.Collectors;
import java.util.stream.IntStream;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.IllegalTransactionStateException;
import org.springframework.transaction.support.TransactionTemplate;

@IntegrationTest
class MerchantWebhooksIT {

    private static final String ENDPOINTS = "/api/v1/merchant/webhooks/endpoints";
    private static final String DELIVERIES = "/api/v1/merchant/webhooks/deliveries";

    @Autowired
    private TestApi api;

    @Autowired
    private TestUsers users;

    @Autowired
    private GatewaySimulator gateway;

    @Autowired
    private WebhookDispatcher dispatcher;

    @Autowired
    private PayoutSettler settler;

    @Autowired
    private ApplicationEventPublisher publisher;

    @Autowired
    private TransactionTemplate transactions;

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private ObjectMapper objectMapper;

    private WebhookReceiver receiver;
    private AuthResponse merchant;
    private String merchantToken;
    private String customer;

    @BeforeEach
    void setUp() throws Exception {
        receiver = WebhookReceiver.start();
        merchant = users.merchant();
        merchantToken = merchant.accessToken();
        customer = users.customer().accessToken();
        gateway.fundWallet(customer, 100_000);
    }

    @AfterEach
    void stopReceiver() {
        receiver.close();
    }

    @Test
    void paymentEventsAreSignedAndDelivered() throws Exception {
        JsonNode created = api.json(createEndpoint(receiver.url(), "payment.succeeded")
                .andExpect(status().isCreated()));
        String secret = created.get("secret").asText();
        assertThat(secret).startsWith("whsec_");
        assertThat(created.at("/endpoint/secretHint").asText()).endsWith(secret.substring(secret.length() - 4));
        api.get(ENDPOINTS, merchantToken)
                .andExpect(jsonPath("$[0].secret").doesNotExist())
                .andExpect(jsonPath("$[0].eventTypes[0]").value("payment.succeeded"));

        String paymentId = pay(2_500);
        assertThat(dispatcher.dispatchDue()).isGreaterThanOrEqualTo(1);

        assertThat(receiver.received()).hasSize(1);
        WebhookReceiver.Received request = receiver.received().get(0);
        assertThat(request.header("GenzPay-Event-Type")).isEqualTo("payment.succeeded");
        assertThat(validSignature(secret, request)).isTrue();
        assertThat(validSignature("whsec_wrong", request)).isFalse();
        JsonNode body = objectMapper.readTree(request.body());
        assertThat(body.get("type").asText()).isEqualTo("payment.succeeded");
        assertThat(body.get("id").asText()).isEqualTo(request.header("GenzPay-Event-Id"));
        assertThat(body.at("/data/paymentId").asText()).isEqualTo(paymentId);
        assertThat(body.at("/data/amountPaise").asLong()).isEqualTo(2_500);
        assertThat(body.at("/data/status").asText()).isEqualTo("SUCCEEDED");

        JsonNode delivery = api.json(api.get(DELIVERIES, merchantToken)).at("/items/0");
        assertThat(delivery.get("status").asText()).isEqualTo("SUCCEEDED");
        assertThat(delivery.get("attempts").asInt()).isEqualTo(1);
        assertThat(delivery.get("lastStatusCode").asInt()).isEqualTo(200);
        assertThat(delivery.get("endpointUrl").asText()).isEqualTo(receiver.url());
        assertThat(delivery.get("id").asText()).isEqualTo(request.header("GenzPay-Delivery-Id"));
        api.get(DELIVERIES + "/" + delivery.get("id").asText(), merchantToken)
                .andExpect(jsonPath("$.payload").value(request.body()))
                .andExpect(jsonPath("$.attempts.length()").value(1))
                .andExpect(jsonPath("$.attempts[0].statusCode").value(200))
                .andExpect(jsonPath("$.attempts[0].responseBody").value("{\"ok\":true}"));
    }

    @Test
    void onlyEnabledEndpointsGetTheEventsTheyChose() throws Exception {
        createEndpoint(receiver.url(), "refund.created").andExpect(status().isCreated());
        String muted = api.json(createEndpoint(receiver.url(), "payment.succeeded")).at("/endpoint/id").asText();
        api.put(ENDPOINTS + "/" + muted, merchantToken,
                        Map.of("url", receiver.url(), "eventTypes", List.of("payment.succeeded"), "enabled", false))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.enabled").value(false));

        String paymentId = pay(4_000);
        api.post("/api/v1/merchant/payments/" + paymentId + "/refunds", merchantToken,
                Map.of("amountPaise", 1_000, "reason", "Order cancelled")).andExpect(status().isCreated());
        dispatcher.dispatchDue();

        assertThat(receiver.received()).hasSize(1);
        JsonNode body = objectMapper.readTree(receiver.received().get(0).body());
        assertThat(body.get("type").asText()).isEqualTo("refund.created");
        assertThat(body.at("/data/amountPaise").asLong()).isEqualTo(1_000);
        assertThat(body.at("/data/payment/refundedPaise").asLong()).isEqualTo(1_000);
        assertThat(body.at("/data/payment/status").asText()).isEqualTo("PARTIALLY_REFUNDED");
        api.get(DELIVERIES, merchantToken).andExpect(jsonPath("$.totalItems").value(1));
    }

    @Test
    void payoutsSendCreatedThenPaid() throws Exception {
        createEndpoint(receiver.url(), "payout.created", "payout.paid").andExpect(status().isCreated());
        pay(20_000);
        api.post("/api/v1/merchant/payouts", merchantToken, Map.of("amountPaise", 5_000))
                .andExpect(status().isCreated());
        settler.settleDue();
        dispatcher.dispatchDue();

        Map<String, JsonNode> byType = receiver.received().stream()
                .map(request -> read(request.body()))
                .collect(Collectors.toMap(body -> body.get("type").asText(), body -> body));
        assertThat(byType).containsOnlyKeys("payout.created", "payout.paid");
        assertThat(byType.get("payout.created").at("/data/status").asText()).isEqualTo("PROCESSING");
        assertThat(byType.get("payout.paid").at("/data/status").asText()).isEqualTo("PAID");
        assertThat(byType.get("payout.paid").at("/data/utr").asText()).isNotBlank();
        assertThat(byType.get("payout.paid").at("/data/amountPaise").asLong()).isEqualTo(5_000);
    }

    @Test
    void failuresRetryWithBackoffThenStopUntilRetriedByHand() throws Exception {
        receiver.answerWith(500);
        createEndpoint(receiver.url(), "payment.succeeded").andExpect(status().isCreated());
        pay(1_500);

        dispatcher.dispatchDue();
        JsonNode first = onlyDelivery();
        assertThat(first.get("status").asText()).isEqualTo("RETRYING");
        assertThat(first.get("attempts").asInt()).isEqualTo(1);
        assertThat(first.get("lastStatusCode").asInt()).isEqualTo(500);
        Instant next = Instant.parse(first.get("nextAttemptAt").asText());
        assertThat(next).isBetween(Instant.now().plusSeconds(50), Instant.now().plusSeconds(70));

        dispatcher.dispatchDue();
        assertThat(receiver.received()).hasSize(1);

        String deliveryId = first.get("id").asText();
        makeDue(deliveryId);
        dispatcher.dispatchDue();
        JsonNode second = onlyDelivery();
        assertThat(second.get("status").asText()).isEqualTo("RETRYING");
        assertThat(Instant.parse(second.get("nextAttemptAt").asText()))
                .isAfter(Instant.now().plusSeconds(4 * 60));

        makeDue(deliveryId);
        dispatcher.dispatchDue();
        JsonNode dead = onlyDelivery();
        assertThat(dead.get("status").asText()).isEqualTo("DEAD");
        assertThat(dead.get("attempts").asInt()).isEqualTo(3);
        assertThat(dead.path("nextAttemptAt").isMissingNode()).isTrue();

        receiver.answerWith(204);
        api.post(DELIVERIES + "/" + deliveryId + "/retry", merchantToken, Map.of())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PENDING"));
        api.post(DELIVERIES + "/" + deliveryId + "/retry", merchantToken, Map.of())
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("INVALID_DELIVERY_STATE"));
        dispatcher.dispatchDue();
        JsonNode delivered = onlyDelivery();
        assertThat(delivered.get("status").asText()).isEqualTo("SUCCEEDED");
        assertThat(delivered.get("attempts").asInt()).isEqualTo(4);
        assertThat(receiver.received()).hasSize(4);
        assertThat(receiver.received().stream().map(WebhookReceiver.Received::body).distinct()).hasSize(1);
        api.get(DELIVERIES + "/" + deliveryId, merchantToken)
                .andExpect(jsonPath("$.attempts.length()").value(4))
                .andExpect(jsonPath("$.attempts[0].attempt").value(4))
                .andExpect(jsonPath("$.attempts[3].statusCode").value(500));
    }

    @Test
    void unreachableEndpointsRecordTheError() throws Exception {
        int closedPort;
        try (ServerSocket socket = new ServerSocket(0)) {
            closedPort = socket.getLocalPort();
        }
        createEndpoint("http://127.0.0.1:" + closedPort + "/hooks", "payment.succeeded")
                .andExpect(status().isCreated());
        pay(1_000);
        dispatcher.dispatchDue();

        JsonNode delivery = onlyDelivery();
        assertThat(delivery.get("status").asText()).isEqualTo("RETRYING");
        assertThat(delivery.path("lastStatusCode").isMissingNode()).isTrue();
        assertThat(delivery.get("lastError").asText()).isEqualTo("Could not connect to the endpoint");
    }

    @Test
    void outboxRowsRollBackWithTheChangeThatMadeThem() throws Exception {
        createEndpoint(receiver.url(), "payment.succeeded").andExpect(status().isCreated());
        UUID merchantId = merchant.user().merchantId();
        WebhookEvent event = new WebhookEvent(merchantId, WebhookEventType.PAYMENT_SUCCEEDED, Map.of("n", 1));

        transactions.executeWithoutResult(status -> {
            publisher.publishEvent(event);
            status.setRollbackOnly();
        });
        assertThat(countFor("webhook_events", merchantId)).isZero();
        assertThat(countFor("webhook_deliveries", merchantId)).isZero();

        assertThatThrownBy(() -> publisher.publishEvent(event)).isInstanceOf(IllegalTransactionStateException.class);

        transactions.executeWithoutResult(status -> publisher.publishEvent(event));
        assertThat(countFor("webhook_events", merchantId)).isEqualTo(1);
        assertThat(countFor("webhook_deliveries", merchantId)).isEqualTo(1);
    }

    @Test
    void twoDispatchersNeverSendTheSameDelivery() throws Exception {
        createEndpoint(receiver.url(), "payment.succeeded").andExpect(status().isCreated());
        UUID merchantId = merchant.user().merchantId();
        transactions.executeWithoutResult(status -> IntStream.range(0, 30).forEach(n -> publisher.publishEvent(
                new WebhookEvent(merchantId, WebhookEventType.PAYMENT_SUCCEEDED, Map.of("n", n)))));

        CountDownLatch start = new CountDownLatch(1);
        List<CompletableFuture<Void>> workers = IntStream.range(0, 2)
                .mapToObj(n -> CompletableFuture.runAsync(() -> {
                    await(start);
                    while (dispatcher.dispatchDue() > 0) {
                        Thread.onSpinWait();
                    }
                }))
                .toList();
        start.countDown();
        CompletableFuture.allOf(workers.toArray(CompletableFuture[]::new)).join();

        List<String> sent = receiver.received().stream().map(r -> r.header("GenzPay-Delivery-Id")).toList();
        assertThat(sent).hasSize(30);
        assertThat(Set.copyOf(sent)).hasSize(30);
        assertThat(jdbc.queryForObject(
                "select count(*) from webhook_deliveries where merchant_id = ? and status = 'SUCCEEDED'",
                Long.class, merchantId)).isEqualTo(30);
    }

    @Test
    void endpointRulesAreChecked() throws Exception {
        createEndpoint("ftp://example.com/hooks", "payment.succeeded")
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("INVALID_WEBHOOK_URL"));
        createEndpoint(receiver.url()).andExpect(status().isBadRequest());
        createEndpoint(receiver.url(), "webhook.test").andExpect(status().isBadRequest());
        createEndpoint(receiver.url(), "payment.exploded").andExpect(status().isBadRequest());

        JsonNode first = api.json(createEndpoint(receiver.url(), "payment.succeeded", "payment.succeeded"));
        assertThat(first.at("/endpoint/eventTypes").size()).isEqualTo(1);
        for (int n = 1; n < 5; n++) {
            createEndpoint(receiver.url(), "payment.failed").andExpect(status().isCreated());
        }
        createEndpoint(receiver.url(), "payment.failed")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("TOO_MANY_WEBHOOK_ENDPOINTS"));

        String endpointId = first.at("/endpoint/id").asText();
        JsonNode rolled = api.json(api.post(ENDPOINTS + "/" + endpointId + "/secret", merchantToken, Map.of())
                .andExpect(status().isOk()));
        assertThat(rolled.get("secret").asText()).isNotEqualTo(first.get("secret").asText());

        api.post(ENDPOINTS + "/" + endpointId + "/test", merchantToken, Map.of())
                .andExpect(status().isAccepted())
                .andExpect(jsonPath("$.eventType").value("webhook.test"))
                .andExpect(jsonPath("$.status").value("PENDING"));
        dispatcher.dispatchDue();
        WebhookReceiver.Received test = receiver.received().get(0);
        assertThat(test.header("GenzPay-Event-Type")).isEqualTo("webhook.test");
        assertThat(validSignature(rolled.get("secret").asText(), test)).isTrue();
    }

    @Test
    void merchantsOnlySeeTheirOwnWebhooks() throws Exception {
        createEndpoint(receiver.url(), "payment.succeeded").andExpect(status().isCreated());
        String endpointId = api.json(api.get(ENDPOINTS, merchantToken)).at("/0/id").asText();
        pay(1_000);
        String deliveryId = onlyDelivery().get("id").asText();
        String other = users.merchant().accessToken();

        api.get(ENDPOINTS, other).andExpect(jsonPath("$.length()").value(0));
        api.get(DELIVERIES, other).andExpect(jsonPath("$.totalItems").value(0));
        api.get(DELIVERIES + "/" + deliveryId, other).andExpect(status().isNotFound());
        api.post(DELIVERIES + "/" + deliveryId + "/retry", other, Map.of()).andExpect(status().isNotFound());
        api.post(ENDPOINTS + "/" + endpointId + "/test", other, Map.of()).andExpect(status().isNotFound());
        api.put(ENDPOINTS + "/" + endpointId, other,
                Map.of("url", receiver.url(), "eventTypes", List.of("payment.failed"))).andExpect(status().isNotFound());
        api.get(ENDPOINTS, customer).andExpect(status().isForbidden());
    }

    private ResultActions createEndpoint(String url, String... eventTypes)
            throws Exception {
        return api.post(ENDPOINTS, merchantToken, Map.of("url", url, "eventTypes", List.of(eventTypes)));
    }

    private String pay(long amountPaise) throws Exception {
        return api.json(api.post("/api/v1/payments", customer, Map.of("merchantId", merchant.user().merchantId(),
                "amountPaise", amountPaise, "pin", TestUsers.PIN)).andExpect(status().isCreated()))
                .get("id").asText();
    }

    private JsonNode onlyDelivery() throws Exception {
        JsonNode page = api.json(api.get(DELIVERIES, merchantToken));
        assertThat(page.get("totalItems").asLong()).isEqualTo(1);
        return page.at("/items/0");
    }

    private void makeDue(String deliveryId) {
        jdbc.update("update webhook_deliveries set next_attempt_at = now() where id = ?", UUID.fromString(deliveryId));
    }

    private long countFor(String table, UUID merchantId) {
        return jdbc.queryForObject("select count(*) from " + table + " where merchant_id = ?", Long.class, merchantId);
    }

    private JsonNode read(String body) {
        try {
            return objectMapper.readTree(body);
        } catch (Exception ex) {
            throw new IllegalStateException(ex);
        }
    }

    private static void await(CountDownLatch latch) {
        try {
            latch.await();
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
        }
    }

    private static boolean validSignature(String secret, WebhookReceiver.Received request) throws Exception {
        Map<String, String> parts = Arrays.stream(request.header("GenzPay-Signature").split(","))
                .map(part -> part.split("=", 2))
                .collect(Collectors.toMap(pair -> pair[0], pair -> pair[1]));
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
        String expected = HexFormat.of().formatHex(
                mac.doFinal((parts.get("t") + "." + request.body()).getBytes(StandardCharsets.UTF_8)));
        long age = Instant.now().getEpochSecond() - Long.parseLong(parts.get("t"));
        return expected.equals(parts.get("v1")) && age >= 0 && age < 300;
    }
}
