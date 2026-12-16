package com.genzpay.payment;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.genzpay.auth.api.AuthResponse;
import com.genzpay.common.error.ApiException;
import com.genzpay.common.error.ErrorCode;
import com.genzpay.common.security.AuthenticatedUser;
import com.genzpay.payment.api.RefundRequest;
import com.genzpay.payment.service.RefundService;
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
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.ResultActions;

@IntegrationTest
class RefundIT {

    @Autowired
    private TestApi api;

    @Autowired
    private GatewaySimulator gateway;

    @Autowired
    private TestUsers users;

    @Autowired
    private RefundService refundService;

    @Autowired
    private JdbcTemplate jdbc;

    private String customer;
    private String merchant;
    private AuthResponse merchantAuth;
    private String paymentId;

    @BeforeEach
    void paidPayment() throws Exception {
        customer = users.customer().accessToken();
        merchantAuth = users.merchant();
        merchant = merchantAuth.accessToken();
        gateway.fundWallet(customer, 10_000);
        paymentId = api.json(api.post("/api/v1/payments", customer,
                        Map.of("merchantId", merchantAuth.user().merchantId(), "amountPaise", 10_000, "pin", TestUsers.PIN)))
                .get("id").asText();
    }

    @Test
    void partialThenFullRefundReturnsEverythingToTheWallet() throws Exception {
        refund(merchant, 4_000)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.feeReversedPaise").value(80));
        api.get(paymentPath(), merchant).andExpect(jsonPath("$.payment.status").value("PARTIALLY_REFUNDED"));

        refund(merchant, 6_000).andExpect(status().isCreated()).andExpect(jsonPath("$.feeReversedPaise").value(120));

        assertThat(api.walletBalance(customer)).isEqualTo(10_000);
        assertThat(api.merchantBalance(merchant)).isZero();
        api.get(paymentPath(), merchant)
                .andExpect(jsonPath("$.payment.status").value("REFUNDED"))
                .andExpect(jsonPath("$.payment.refundablePaise").value(0))
                .andExpect(jsonPath("$.refunds.length()").value(2));
        assertThat(postingsSum()).isZero();
    }

    @Test
    void refundCannotExceedThePayment() throws Exception {
        refund(merchant, 7_000).andExpect(status().isCreated());

        refund(merchant, 3_001)
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("REFUND_EXCEEDS_PAYMENT"));
        assertThat(api.walletBalance(customer)).isEqualTo(7_000);
    }

    @Test
    void failedPaymentCannotBeRefunded() throws Exception {
        String failedId = api.json(api.post("/api/v1/payments", customer,
                        Map.of("merchantId", merchantAuth.user().merchantId(), "amountPaise", 1, "pin", TestUsers.PIN)))
                .get("id").asText();

        api.post("/api/v1/merchant/payments/" + failedId + "/refunds", merchant, Map.of("amountPaise", 1))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("INVALID_PAYMENT_STATE"));
    }

    @Test
    void onlyTheOwningMerchantAdminCanRefund() throws Exception {
        refund(users.merchant().accessToken(), 100).andExpect(status().isNotFound());
        refund(customer, 100).andExpect(status().isForbidden());
    }

    @Test
    void parallelRefundsNeverExceedThePayment() throws Exception {
        AuthenticatedUser admin = new AuthenticatedUser(merchantAuth.user().id(), merchantAuth.user().email(),
                merchantAuth.user().role(), merchantAuth.user().merchantId());
        int attempts = 10;
        ExecutorService pool = Executors.newFixedThreadPool(attempts);
        CountDownLatch start = new CountDownLatch(1);
        List<Future<Boolean>> results = new ArrayList<>();
        for (int i = 0; i < attempts; i++) {
            results.add(pool.submit(() -> {
                start.await();
                try {
                    refundService.refund(admin, UUID.fromString(paymentId), new RefundRequest(3_000, null));
                    return true;
                } catch (ApiException ex) {
                    assertThat(ex.code()).isEqualTo(ErrorCode.REFUND_EXCEEDS_PAYMENT);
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

        assertThat(succeeded).isEqualTo(3);
        assertThat(api.walletBalance(customer)).isEqualTo(9_000);
        api.get(paymentPath(), merchant).andExpect(jsonPath("$.payment.refundedPaise").value(9_000));
        assertThat(postingsSum()).isZero();
    }

    private ResultActions refund(String token, long amountPaise) throws Exception {
        return api.post(paymentPath() + "/refunds", token, Map.of("amountPaise", amountPaise, "reason", "Order cancelled"));
    }

    private String paymentPath() {
        return "/api/v1/merchant/payments/" + paymentId;
    }

    private Long postingsSum() {
        return jdbc.queryForObject("select coalesce(sum(amount_paise), 0) from postings", Long.class);
    }
}
