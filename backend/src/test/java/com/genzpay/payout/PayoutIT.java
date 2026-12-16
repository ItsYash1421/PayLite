package com.genzpay.payout;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.genzpay.account.domain.AccountType;
import com.genzpay.account.service.AccountService;
import com.genzpay.auth.api.AuthResponse;
import com.genzpay.common.idempotency.IdempotencyFilter;
import com.genzpay.ledger.repository.PostingRepository;
import com.genzpay.ledger.service.LedgerService;
import com.genzpay.payout.repository.PayoutRepository;
import com.genzpay.payout.service.PayoutSettler;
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
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

@IntegrationTest
class PayoutIT {

    private static final long SALE = 100_000;
    private static final long NET_SALE = 98_000;

    @Autowired
    private TestUsers users;

    @Autowired
    private TestApi api;

    @Autowired
    private GatewaySimulator gateway;

    @Autowired
    private PayoutSettler settler;

    @Autowired
    private PayoutRepository payoutRepository;

    @Autowired
    private PostingRepository postingRepository;

    @Autowired
    private AccountService accountService;

    @Autowired
    private LedgerService ledgerService;

    @Autowired
    private MockMvc mvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void payoutMovesMoneyToClearingThenTheBankConfirmsIt() throws Exception {
        AuthResponse merchant = merchantWithSale();
        long gatewayBefore = systemBalance(AccountType.GATEWAY_CLEARING);

        JsonNode payout = api.json(api.post("/api/v1/merchant/payouts", merchant.accessToken(),
                        Map.of("amountPaise", 60_000))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PROCESSING"))
                .andExpect(jsonPath("$.accountLast4").value("4821"))
                .andExpect(jsonPath("$.bankName").value("HDFC Bank")));
        assertThat(api.merchantBalance(merchant.accessToken())).isEqualTo(NET_SALE - 60_000);

        settler.settleDue();

        api.get("/api/v1/merchant/payouts", merchant.accessToken())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].id").value(payout.get("id").asText()))
                .andExpect(jsonPath("$.items[0].status").value("PAID"))
                .andExpect(jsonPath("$.items[0].utr").value(org.hamcrest.Matchers.matchesPattern("GPAY\\d{14}")));
        assertThat(systemBalance(AccountType.GATEWAY_CLEARING)).isEqualTo(gatewayBefore - 60_000);
        assertThat(postingRepository.sumAll()).isZero();
    }

    @Test
    void payoutLargerThanBalanceIsRefusedAndLeavesNoTrace() throws Exception {
        AuthResponse merchant = merchantWithSale();
        long payoutsBefore = payoutRepository.count();

        api.post("/api/v1/merchant/payouts", merchant.accessToken(), Map.of("amountPaise", NET_SALE + 1))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("INSUFFICIENT_FUNDS"));
        api.post("/api/v1/merchant/payouts", merchant.accessToken(), Map.of("amountPaise", 50))
                .andExpect(status().isBadRequest());

        assertThat(payoutRepository.count()).isEqualTo(payoutsBefore);
        assertThat(api.merchantBalance(merchant.accessToken())).isEqualTo(NET_SALE);
    }

    @Test
    void merchantsThatAreNotActiveCannotWithdraw() throws Exception {
        api.post("/api/v1/merchant/payouts", users.pendingMerchant().accessToken(), Map.of("amountPaise", 1_000))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("MERCHANT_NOT_ACTIVE"));
    }

    @Test
    void concurrentPayoutsNeverOverdrawTheSettlementAccount() throws Exception {
        AuthResponse merchant = merchantWithSale();
        int attempts = 8;
        ExecutorService pool = Executors.newFixedThreadPool(attempts);
        CountDownLatch start = new CountDownLatch(1);
        List<Future<Integer>> results = new ArrayList<>();
        for (int i = 0; i < attempts; i++) {
            results.add(pool.submit(() -> {
                start.await();
                return api.post("/api/v1/merchant/payouts", merchant.accessToken(), Map.of("amountPaise", 30_000))
                        .andReturn().getResponse().getStatus();
            }));
        }
        start.countDown();
        List<Integer> statuses = new ArrayList<>();
        for (Future<Integer> result : results) {
            statuses.add(result.get());
        }
        pool.shutdown();

        assertThat(statuses).filteredOn(code -> code == 201).hasSize(3);
        assertThat(statuses).filteredOn(code -> code == 422).hasSize(attempts - 3);
        assertThat(api.merchantBalance(merchant.accessToken())).isEqualTo(NET_SALE - 90_000);
    }

    @Test
    void repeatedRequestWithTheSameKeyCreatesOnePayout() throws Exception {
        AuthResponse merchant = merchantWithSale();
        String key = UUID.randomUUID().toString();

        String first = withKey(merchant.accessToken(), key).andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        String second = withKey(merchant.accessToken(), key).andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();

        assertThat(objectMapper.readTree(second).get("id")).isEqualTo(objectMapper.readTree(first).get("id"));
        assertThat(api.merchantBalance(merchant.accessToken())).isEqualTo(NET_SALE - 10_000);
    }

    @Test
    void adminSeesPayoutsAcrossMerchantsAndPlatformTotals() throws Exception {
        AuthResponse merchant = merchantWithSale();
        api.post("/api/v1/merchant/payouts", merchant.accessToken(), Map.of("amountPaise", 20_000));
        String admin = users.platformAdmin().accessToken();

        JsonNode processing = api.json(api.get("/api/v1/admin/payouts?status=PROCESSING&size=100", admin)
                .andExpect(status().isOk()));
        assertThat(processing.get("items").findValuesAsText("merchantName")).contains("Chai Point");
        api.get("/api/v1/admin/overview", admin)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.merchantsByStatus.ACTIVE").isNumber())
                .andExpect(jsonPath("$.payoutsInFlightCount").isNumber())
                .andExpect(jsonPath("$.platformFeesPaise").isNumber());
        api.get("/api/v1/admin/overview", merchant.accessToken()).andExpect(status().isForbidden());
        api.post("/api/v1/merchant/payouts", admin, Map.of("amountPaise", 1_000)).andExpect(status().isForbidden());

        settler.settleDue();
        assertThat(systemBalance(AccountType.PAYOUT_CLEARING)).isZero();
    }

    private AuthResponse merchantWithSale() throws Exception {
        AuthResponse merchant = users.merchant();
        String customer = users.customer().accessToken();
        gateway.fundWallet(customer, SALE);
        api.post("/api/v1/payments", customer, Map.of("merchantId", merchant.user().merchantId(),
                        "amountPaise", SALE, "pin", TestUsers.PIN))
                .andExpect(status().isCreated());
        return merchant;
    }

    private org.springframework.test.web.servlet.ResultActions withKey(String token, String key) throws Exception {
        return mvc.perform(post("/api/v1/merchant/payouts")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .header(IdempotencyFilter.KEY_HEADER, key)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"amountPaise\":10000}"));
    }

    private long systemBalance(AccountType type) {
        return ledgerService.balanceOf(accountService.systemAccount(type)).paise();
    }
}
