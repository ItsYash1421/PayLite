package com.genzpay.payment;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.genzpay.auth.api.AuthResponse;
import com.genzpay.support.GatewaySimulator;
import com.genzpay.support.IntegrationTest;
import com.genzpay.support.TestApi;
import com.genzpay.support.TestUsers;
import java.sql.Timestamp;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;

@IntegrationTest
class MerchantOverviewIT {

    private static final String OVERVIEW = "/api/v1/merchant/overview";

    @Autowired
    private TestApi api;

    @Autowired
    private GatewaySimulator gateway;

    @Autowired
    private TestUsers users;

    @Autowired
    private JdbcTemplate jdbc;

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

    @Test
    void summarisesCapturedFailedRefundedAndFees() throws Exception {
        String first = pay(30_000);
        pay(20_000);
        pay(500_000);
        api.post("/api/v1/merchant/payments/" + first + "/refunds", merchant, Map.of("amountPaise", 10_000))
                .andExpect(status().isCreated());

        JsonNode overview = api.json(api.get(OVERVIEW + "?days=7", merchant).andExpect(status().isOk()));

        assertThat(overview.get("timezone").asText()).isEqualTo("Asia/Kolkata");
        assertThat(overview.get("volumePaise").asLong()).isEqualTo(50_000);
        assertThat(overview.get("capturedCount").asLong()).isEqualTo(2);
        assertThat(overview.get("failedCount").asLong()).isEqualTo(1);
        assertThat(overview.get("successRate").asDouble()).isEqualTo(2.0 / 3);
        assertThat(overview.get("refundedPaise").asLong()).isEqualTo(10_000);
        assertThat(overview.get("feesPaise").asLong()).isEqualTo(800);
        assertThat(overview.get("netPaise").asLong()).isEqualTo(50_000 - 10_000 - 800);
        assertThat(overview.get("daily")).hasSize(7);
        assertThat(overview.at("/daily/6/volumePaise").asLong()).isEqualTo(50_000);
        assertThat(overview.at("/daily/6/date").asText()).isEqualTo(overview.get("to").asText());
    }

    @Test
    void bucketsPaymentsByDayAndLeavesOlderOnesOut() throws Exception {
        backdate(pay(10_000), Duration.ofDays(2));
        backdate(pay(5_000), Duration.ofDays(30));
        pay(1_000);

        JsonNode overview = api.json(api.get(OVERVIEW + "?days=7", merchant).andExpect(status().isOk()));

        assertThat(overview.get("volumePaise").asLong()).isEqualTo(11_000);
        assertThat(overview.at("/daily/4/volumePaise").asLong()).isEqualTo(10_000);
        assertThat(overview.at("/daily/5/volumePaise").asLong()).isZero();
        assertThat(overview.at("/daily/6/capturedCount").asLong()).isEqualTo(1);
    }

    @Test
    void emptyMerchantHasNoSuccessRate() throws Exception {
        api.get(OVERVIEW, merchant)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.daily.length()").value(14))
                .andExpect(jsonPath("$.volumePaise").value(0))
                .andExpect(jsonPath("$.successRate").doesNotExist());
    }

    @Test
    void rejectsOutOfRangeWindowsAndCustomers() throws Exception {
        api.get(OVERVIEW + "?days=0", merchant).andExpect(status().isBadRequest());
        api.get(OVERVIEW + "?days=400", merchant).andExpect(status().isBadRequest());
        api.get(OVERVIEW, customer).andExpect(status().isForbidden());
    }

    private String pay(long amountPaise) throws Exception {
        return api.json(api.post("/api/v1/payments", customer,
                Map.of("merchantId", merchantId, "amountPaise", amountPaise, "description", "Cold coffee",
                        "pin", TestUsers.PIN)))
                .get("id").asText();
    }

    private void backdate(String paymentId, Duration age) {
        jdbc.update("update payments set created_at = ? where id = ?::uuid",
                Timestamp.from(Instant.now().minus(age)), paymentId);
    }
}
