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
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.ResultActions;

@IntegrationTest
class WalletPaymentIT {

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
    void paymentMovesMoneyToTheMerchantLessTheFee() throws Exception {
        JsonNode payment = api.json(pay(customer, merchantId, 50_000)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("SUCCEEDED"))
                .andExpect(jsonPath("$.feePaise").value(1_000))
                .andExpect(jsonPath("$.amountDisplay").value("₹500.00")));

        assertThat(api.walletBalance(customer)).isEqualTo(50_000);
        assertThat(api.merchantBalance(merchant)).isEqualTo(49_000);
        assertThat(journalSum("payment:" + payment.get("id").asText())).isZero();
        assertThat(allPostingsSum()).isZero();
    }

    @Test
    void paymentAboveTheBalanceIsRecordedAsFailed() throws Exception {
        pay(customer, merchantId, 100_001)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("FAILED"))
                .andExpect(jsonPath("$.failureCode").value("INSUFFICIENT_FUNDS"));

        assertThat(api.walletBalance(customer)).isEqualTo(100_000);
        assertThat(api.merchantBalance(merchant)).isZero();
        api.get("/api/v1/payments", customer)
                .andExpect(jsonPath("$.items[0].status").value("FAILED"))
                .andExpect(jsonPath("$.items[1].kind").value("WALLET_TOP_UP"))
                .andExpect(jsonPath("$.totalItems").value(2));
    }

    @Test
    void customerSeesWhoTheyPaid() throws Exception {
        String paymentId = api.json(pay(customer, merchantId, 2_500)
                .andExpect(jsonPath("$.merchantName").isNotEmpty())).get("id").asText();
        String merchantName = jdbc.queryForObject("select name from merchants where id = ?", String.class,
                merchantId);

        api.get("/api/v1/payments", customer)
                .andExpect(jsonPath("$.items[0].merchantName").value(merchantName))
                .andExpect(jsonPath("$.items[1].kind").value("WALLET_TOP_UP"))
                .andExpect(jsonPath("$.items[1].merchantName").doesNotExist());
        api.get("/api/v1/payments/" + paymentId, customer)
                .andExpect(jsonPath("$.payment.merchantName").value(merchantName));
        api.get("/api/v1/merchant/payments/" + paymentId, merchant)
                .andExpect(jsonPath("$.payment.merchantName").doesNotExist());
    }

    @Test
    void customerWithOnlyTopUpsCanListPayments() throws Exception {
        api.get("/api/v1/payments", customer)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].kind").value("WALLET_TOP_UP"))
                .andExpect(jsonPath("$.items[0].merchantName").doesNotExist());
    }

    @Test
    void merchantSeesTheirPaymentsAndTheTimeline() throws Exception {
        String paymentId = api.json(pay(customer, merchantId, 2_500)).get("id").asText();
        pay(customer, merchantId, 999_999).andExpect(jsonPath("$.status").value("FAILED"));

        api.get("/api/v1/merchant/payments", merchant)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalItems").value(2));
        api.get("/api/v1/merchant/payments?status=SUCCEEDED", merchant)
                .andExpect(jsonPath("$.totalItems").value(1))
                .andExpect(jsonPath("$.items[0].id").value(paymentId));
        api.get("/api/v1/merchant/payments/" + paymentId, merchant)
                .andExpect(jsonPath("$.payment.status").value("SUCCEEDED"))
                .andExpect(jsonPath("$.timeline.length()").value(2));
        api.get("/api/v1/merchant/payments/" + paymentId, users.merchant().accessToken())
                .andExpect(status().isNotFound());
    }

    @Test
    void unknownMerchantIsRejected() throws Exception {
        pay(customer, UUID.randomUUID(), 100).andExpect(status().isNotFound());
    }

    @Test
    void onlyCustomersCanPayAndOnlyMerchantsSeeMerchantViews() throws Exception {
        pay(merchant, merchantId, 100).andExpect(status().isForbidden());
        api.get("/api/v1/merchant/payments", customer).andExpect(status().isForbidden());
        api.get("/api/v1/merchant/payments?status=NOT_A_STATUS", merchant)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("MALFORMED_REQUEST"));
    }

    private ResultActions pay(String token, UUID merchant, long amountPaise)
            throws Exception {
        return api.post("/api/v1/payments", token,
                Map.of("merchantId", merchant, "amountPaise", amountPaise, "description", "Masala chai",
                        "pin", TestUsers.PIN));
    }

    private Long journalSum(String reference) {
        return jdbc.queryForObject("""
                select coalesce(sum(p.amount_paise), 0) from postings p
                join journal_entries j on j.id = p.journal_id where j.reference = ?
                """, Long.class, reference);
    }

    private Long allPostingsSum() {
        return jdbc.queryForObject("select coalesce(sum(amount_paise), 0) from postings", Long.class);
    }
}
