package com.genzpay.spend;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.genzpay.auth.api.AuthResponse;
import com.genzpay.support.GatewaySimulator;
import com.genzpay.support.IntegrationTest;
import com.genzpay.support.TestApi;
import com.genzpay.support.TestUsers;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;

@IntegrationTest
class SpendsIT {

    @Autowired
    private TestApi api;

    @Autowired
    private TestUsers users;

    @Autowired
    private GatewaySimulator gateway;

    @Autowired
    private JdbcTemplate jdbc;

    private String customer;
    private String admin;
    private AuthResponse chai;
    private AuthResponse books;

    @BeforeEach
    void setUp() throws Exception {
        customer = users.customer().accessToken();
        admin = users.platformAdmin().accessToken();
        chai = users.merchant();
        books = users.merchant();
        gateway.fundWallet(customer, 100_000);
    }

    @AfterEach
    void restoreFlags() throws Exception {
        for (String flag : new String[] {"SPENDS", "PAY_AGAIN"}) {
            api.put("/api/v1/admin/flags/" + flag, admin, Map.of("enabled", true)).andExpect(status().isOk());
        }
    }

    @Test
    void newCustomerSeesAnEmptyWeek() throws Exception {
        api.get("/api/v1/spends?period=WEEK", customer)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.buckets.length()").value(7))
                .andExpect(jsonPath("$.totalPaise").value(0))
                .andExpect(jsonPath("$.paymentCount").value(0))
                .andExpect(jsonPath("$.categories.length()").value(0))
                .andExpect(jsonPath("$.topShops.length()").value(0));
        api.get("/api/v1/payees", customer).andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void spendsCountSettledPaymentsNetOfRefunds() throws Exception {
        pay(chai, 10_000);
        String refunded = pay(chai, 4_000);
        pay(books, 3_000);
        pay(books, 999_999);
        api.post("/api/v1/merchant/payments/" + refunded + "/refunds", chai.accessToken(),
                Map.of("amountPaise", 1_000, "reason", "Short")).andExpect(status().isCreated());

        JsonNode week = api.json(api.get("/api/v1/spends?period=WEEK", customer));

        assertThat(week.get("totalPaise").asLong()).isEqualTo(16_000);
        assertThat(week.get("totalDisplay").asText()).isEqualTo("₹160.00");
        assertThat(week.get("paymentCount").asLong()).isEqualTo(3);
        assertThat(week.get("buckets").get(6).get("totalPaise").asLong()).isEqualTo(16_000);
        assertThat(week.get("categories").get(0).get("category").asText()).isEqualTo("FOOD_AND_BEVERAGES");
        assertThat(week.get("topShops").get(0).get("merchantId").asText())
                .isEqualTo(chai.user().merchantId().toString());
        assertThat(week.get("topShops").get(0).get("totalPaise").asLong()).isEqualTo(13_000);
        assertThat(week.get("topShops").get(1).get("totalPaise").asLong()).isEqualTo(3_000);
    }

    @Test
    void olderPaymentsLandInThePreviousWeekAndInTheYear() throws Exception {
        String old = pay(chai, 7_000);
        jdbc.update("update payments set created_at = now() - interval '9 days' where id = ?", UUID.fromString(old));
        pay(chai, 2_000);

        api.get("/api/v1/spends?period=WEEK", customer)
                .andExpect(jsonPath("$.totalPaise").value(2_000))
                .andExpect(jsonPath("$.previousTotalPaise").value(7_000));
        api.get("/api/v1/spends?period=MONTH", customer)
                .andExpect(jsonPath("$.buckets.length()").value(30))
                .andExpect(jsonPath("$.totalPaise").value(9_000));
        api.get("/api/v1/spends?period=YEAR", customer)
                .andExpect(jsonPath("$.buckets.length()").value(12))
                .andExpect(jsonPath("$.totalPaise").value(9_000));
    }

    @Test
    void payeesListShopsMostRecentFirst() throws Exception {
        pay(chai, 1_500);
        pay(chai, 2_500);
        pay(books, 3_000);

        api.get("/api/v1/payees", customer)
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].merchantId").value(books.user().merchantId().toString()))
                .andExpect(jsonPath("$[0].timesPaid").value(1))
                .andExpect(jsonPath("$[1].merchantId").value(chai.user().merchantId().toString()))
                .andExpect(jsonPath("$[1].timesPaid").value(2))
                .andExpect(jsonPath("$[1].lastAmountPaise").value(2_500))
                .andExpect(jsonPath("$[1].handle").isNotEmpty());
    }

    @Test
    void badPeriodIsRejected() throws Exception {
        api.get("/api/v1/spends?period=DECADE", customer).andExpect(status().isBadRequest());
    }

    @Test
    void flagsTurnTheEndpointsOff() throws Exception {
        api.put("/api/v1/admin/flags/SPENDS", admin, Map.of("enabled", false)).andExpect(status().isOk());
        api.put("/api/v1/admin/flags/PAY_AGAIN", admin, Map.of("enabled", false)).andExpect(status().isOk());

        api.get("/api/v1/spends", customer).andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("FEATURE_DISABLED"));
        api.get("/api/v1/payees", customer).andExpect(status().isForbidden());
    }

    private String pay(AuthResponse merchant, long amountPaise) throws Exception {
        return api.json(api.post("/api/v1/payments", customer, Map.of("merchantId", merchant.user().merchantId(),
                "amountPaise", amountPaise, "pin", TestUsers.PIN))).get("id").asText();
    }
}
