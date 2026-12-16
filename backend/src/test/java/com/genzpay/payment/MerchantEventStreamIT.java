package com.genzpay.payment;

import static org.assertj.core.api.Assertions.assertThat;
import static org.awaitility.Awaitility.await;

import com.genzpay.auth.api.AuthResponse;
import com.genzpay.payment.live.MerchantEventHub;
import com.genzpay.support.GatewaySimulator;
import com.genzpay.support.IntegrationTest;
import com.genzpay.support.TestApi;
import com.genzpay.support.TestUsers;
import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.CopyOnWriteArrayList;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.server.LocalServerPort;

@IntegrationTest
class MerchantEventStreamIT {

    @LocalServerPort
    private int port;

    @Autowired
    private TestApi api;

    @Autowired
    private GatewaySimulator gateway;

    @Autowired
    private TestUsers users;

    @Autowired
    private MerchantEventHub hub;

    private final HttpClient http = HttpClient.newHttpClient();
    private final List<EventStream> streams = new CopyOnWriteArrayList<>();
    private String customer;
    private String merchant;
    private UUID merchantId;

    @BeforeEach
    void setUp() throws Exception {
        customer = users.customer().accessToken();
        AuthResponse merchantAuth = users.merchant();
        merchant = merchantAuth.accessToken();
        merchantId = merchantAuth.user().merchantId();
        gateway.fundWallet(customer, 100_000);
    }

    @AfterEach
    void tearDown() {
        streams.forEach(EventStream::close);
    }

    @Test
    void streamsCommittedPaymentChangesToTheOwningMerchantOnly() throws Exception {
        EventStream own = open(merchant);
        EventStream other = open(users.merchant().accessToken());
        await().atMost(Duration.ofSeconds(10)).until(() -> own.has("event:ready") && other.has("event:ready"));

        String paymentId = api.json(api.post("/api/v1/payments", customer,
                Map.of("merchantId", merchantId, "amountPaise", 12_300, "description", "Vada pav",
                        "pin", TestUsers.PIN))).get("id").asText();

        await().atMost(Duration.ofSeconds(10)).until(() -> own.lines.stream()
                .anyMatch(line -> line.startsWith("data:") && line.contains(paymentId)
                        && line.contains("\"status\":\"SUCCEEDED\"")));
        assertThat(own.lines).contains("event:payment", "id:" + paymentId);
        assertThat(other.lines).doesNotContain("event:payment");
        assertThat(hub.subscriberCount(merchantId)).isEqualTo(1);
    }

    @Test
    void rejectsCustomersAndMissingTokens() throws Exception {
        assertThat(http.send(request(customer), HttpResponse.BodyHandlers.discarding()).statusCode()).isEqualTo(403);
        assertThat(http.send(request(null), HttpResponse.BodyHandlers.discarding()).statusCode()).isEqualTo(401);
    }

    private EventStream open(String token) {
        EventStream stream = new EventStream(http.sendAsync(request(token), HttpResponse.BodyHandlers.ofInputStream()));
        streams.add(stream);
        return stream;
    }

    private HttpRequest request(String token) {
        HttpRequest.Builder builder = HttpRequest.newBuilder(
                URI.create("http://localhost:" + port + "/api/v1/merchant/events"))
                .header("Accept", "text/event-stream");
        if (token != null) {
            builder.header("Authorization", "Bearer " + token);
        }
        return builder.GET().build();
    }

    private static final class EventStream {

        private final List<String> lines = new CopyOnWriteArrayList<>();
        private final CompletableFuture<HttpResponse<InputStream>> response;

        private EventStream(CompletableFuture<HttpResponse<InputStream>> response) {
            this.response = response;
            response.thenAcceptAsync(this::read);
        }

        private boolean has(String line) {
            return lines.contains(line);
        }

        private void read(HttpResponse<InputStream> response) {
            try (BufferedReader reader = new BufferedReader(
                    new InputStreamReader(response.body(), StandardCharsets.UTF_8))) {
                reader.lines().forEach(lines::add);
            } catch (Exception ex) {
                lines.add("closed");
            }
        }

        private void close() {
            response.thenAccept(result -> {
                try {
                    result.body().close();
                } catch (Exception ignored) {
                    lines.add("closed");
                }
            });
            response.cancel(true);
        }
    }
}
