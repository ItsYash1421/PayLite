package com.genzpay.reward;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.genzpay.auth.api.AuthResponse;
import com.genzpay.common.error.ApiException;
import com.genzpay.common.error.ErrorCode;
import com.genzpay.reward.service.RewardService;
import com.genzpay.support.GatewaySimulator;
import com.genzpay.support.IntegrationTest;
import com.genzpay.support.TestApi;
import com.genzpay.support.TestUsers;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.ResultActions;

@IntegrationTest
class RewardsIT {

    private static final long FULL_CARD_PAYMENT = 500_000;

    @Autowired
    private TestApi api;

    @Autowired
    private TestUsers users;

    @Autowired
    private GatewaySimulator gateway;

    @Autowired
    private RewardService rewardService;

    @Autowired
    private JdbcTemplate jdbc;

    private String customer;
    private UUID customerId;
    private String merchant;
    private UUID merchantId;
    private String admin;

    @BeforeEach
    void setUp() throws Exception {
        AuthResponse customerAuth = users.customer();
        customer = customerAuth.accessToken();
        customerId = customerAuth.user().id();
        AuthResponse merchantAuth = users.merchant();
        merchant = merchantAuth.accessToken();
        merchantId = merchantAuth.user().merchantId();
        admin = users.platformAdmin().accessToken();
        gateway.fundWallet(customer, 2_000_000);
    }

    @AfterEach
    void restoreFlag() throws Exception {
        api.put("/api/v1/admin/flags/REWARDS", admin, Map.of("enabled", true)).andExpect(status().isOk());
    }

    @Test
    void paymentEarnsALockedCardThatRevealsItsCoinsOnce() throws Exception {
        JsonNode payment = api.json(pay(2_500).andExpect(jsonPath("$.rewardCardId").isNotEmpty()));
        String cardId = payment.get("rewardCardId").asText();

        api.get("/api/v1/rewards/cards", customer)
                .andExpect(jsonPath("$.items[0].id").value(cardId))
                .andExpect(jsonPath("$.items[0].status").value("LOCKED"))
                .andExpect(jsonPath("$.items[0].coins").doesNotExist())
                .andExpect(jsonPath("$.items[0].merchantName").isNotEmpty());
        api.get("/api/v1/rewards", customer)
                .andExpect(jsonPath("$.coins").value(0))
                .andExpect(jsonPath("$.lockedCards").value(1));

        int coins = api.json(reveal(cardId).andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("REVEALED"))).get("coins").asInt();
        assertThat(coins).isBetween(5, 25);
        reveal(cardId).andExpect(status().isOk()).andExpect(jsonPath("$.coins").value(coins));

        api.get("/api/v1/rewards", customer)
                .andExpect(jsonPath("$.coins").value(coins))
                .andExpect(jsonPath("$.coinsValuePaise").value(coins * 10L))
                .andExpect(jsonPath("$.lockedCards").value(0));
    }

    @Test
    void smallPaymentsEarnNoCard() throws Exception {
        pay(999).andExpect(jsonPath("$.status").value("SUCCEEDED"))
                .andExpect(jsonPath("$.rewardCardId").doesNotExist());
        api.get("/api/v1/rewards", customer).andExpect(jsonPath("$.lockedCards").value(0));
    }

    @Test
    void anotherCustomerCannotRevealYourCard() throws Exception {
        String cardId = api.json(pay(2_500)).get("rewardCardId").asText();
        String stranger = users.customer().accessToken();

        api.post("/api/v1/rewards/cards/" + cardId + "/reveal", stranger, Map.of())
                .andExpect(status().isNotFound());
    }

    @Test
    void redeemingCoinsCreditsTheWalletThroughABalancedJournal() throws Exception {
        revealAll(List.of(api.json(pay(FULL_CARD_PAYMENT)).get("rewardCardId").asText()));
        long walletBefore = api.walletBalance(customer);

        JsonNode redeemed = api.json(api.post("/api/v1/rewards/redeem", customer, Map.of("coins", 100))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.amountPaise").value(1_000))
                .andExpect(jsonPath("$.amountDisplay").value("₹10.00"))
                .andExpect(jsonPath("$.coinsLeft").value(0)));

        assertThat(api.walletBalance(customer)).isEqualTo(walletBefore + 1_000);
        assertThat(journalSum("coins:" + redeemed.get("redemptionId").asText())).isZero();
        assertThat(jdbc.queryForObject("select coalesce(sum(amount_paise), 0) from postings", Long.class)).isZero();
    }

    @Test
    void redeemingIsCheckedAgainstTheMinimumAndTheBalance() throws Exception {
        revealAll(List.of(api.json(pay(FULL_CARD_PAYMENT)).get("rewardCardId").asText()));

        api.post("/api/v1/rewards/redeem", customer, Map.of("coins", 50))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"));
        api.post("/api/v1/rewards/redeem", customer, Map.of("coins", 150))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("NOT_ENOUGH_COINS"));
    }

    @Test
    void concurrentRedemptionsNeverSpendTheSameCoinsTwice() throws Exception {
        revealAll(List.of(api.json(pay(FULL_CARD_PAYMENT)).get("rewardCardId").asText(),
                api.json(pay(FULL_CARD_PAYMENT)).get("rewardCardId").asText()));
        long walletBefore = api.walletBalance(customer);
        int attempts = 6;
        ExecutorService pool = Executors.newFixedThreadPool(attempts);
        CountDownLatch start = new CountDownLatch(1);
        List<Future<Boolean>> results = new ArrayList<>();
        for (int i = 0; i < attempts; i++) {
            results.add(pool.submit(() -> {
                start.await();
                try {
                    rewardService.redeem(customerId, 100);
                    return true;
                } catch (ApiException ex) {
                    assertThat(ex.code()).isEqualTo(ErrorCode.NOT_ENOUGH_COINS);
                    return false;
                }
            }));
        }
        start.countDown();
        int succeeded = 0;
        for (Future<Boolean> result : results) {
            succeeded += result.get() ? 1 : 0;
        }
        pool.shutdown();

        assertThat(succeeded).isEqualTo(2);
        assertThat(api.walletBalance(customer)).isEqualTo(walletBefore + 2_000);
        api.get("/api/v1/rewards", customer).andExpect(jsonPath("$.coins").value(0));
    }

    @Test
    void aFullRefundCancelsTheLockedCard() throws Exception {
        JsonNode payment = api.json(pay(5_000));
        String cardId = payment.get("rewardCardId").asText();

        api.post("/api/v1/merchant/payments/" + payment.get("id").asText() + "/refunds", merchant,
                Map.of("amountPaise", 5_000, "reason", "Order cancelled")).andExpect(status().isCreated());

        reveal(cardId).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("INVALID_REWARD_STATE"));
        api.get("/api/v1/rewards/cards", customer).andExpect(jsonPath("$.totalItems").value(0));
    }

    @Test
    void turningRewardsOffStopsNewCardsButNotPayments() throws Exception {
        api.put("/api/v1/admin/flags/REWARDS", admin, Map.of("enabled", false)).andExpect(status().isOk());

        pay(5_000).andExpect(jsonPath("$.status").value("SUCCEEDED"))
                .andExpect(jsonPath("$.rewardCardId").doesNotExist());
        api.get("/api/v1/rewards", customer)
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("FEATURE_DISABLED"));
    }

    @Test
    void customersWithCoinsSeeTheCoinsBanners() throws Exception {
        Map<String, Object> banner = Map.of("title", "Spend your coins", "body", "Turn coins into wallet money",
                "art", "COINS", "tone", "AMBER", "audience", "HAS_COINS", "priority", 900);
        String bannerId = api.json(api.post("/api/v1/admin/banners", admin, banner)).get("id").asText();
        try {
            assertThat(api.json(api.get("/api/v1/app/config", customer)).get("banners").toString())
                    .doesNotContain("Spend your coins");
            revealAll(List.of(api.json(pay(2_500)).get("rewardCardId").asText()));
            List<String> strip = new ArrayList<>();
            api.json(api.get("/api/v1/app/config", customer)).get("banners").forEach(item -> {
                if (item.get("placement").asText().equals("STRIP")) {
                    strip.add(item.get("title").asText());
                }
            });
            assertThat(strip.get(0)).isEqualTo("Spend your coins");
        } finally {
            api.delete("/api/v1/admin/banners/" + bannerId, admin);
        }
    }

    private ResultActions pay(long amountPaise) throws Exception {
        return api.post("/api/v1/payments", customer,
                Map.of("merchantId", merchantId, "amountPaise", amountPaise, "pin", TestUsers.PIN));
    }

    private ResultActions reveal(String cardId) throws Exception {
        return api.post("/api/v1/rewards/cards/" + cardId + "/reveal", customer, Map.of());
    }

    private void revealAll(List<String> cardIds) throws Exception {
        for (String cardId : cardIds) {
            reveal(cardId).andExpect(status().isOk());
        }
    }

    private long journalSum(String reference) {
        return jdbc.queryForObject("""
                select coalesce(sum(p.amount_paise), 0) from postings p
                join journal_entries j on j.id = p.journal_id
                where j.reference = ?""", Long.class, reference);
    }
}
