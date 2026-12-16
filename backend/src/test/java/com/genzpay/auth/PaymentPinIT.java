package com.genzpay.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.genzpay.auth.api.AuthResponse;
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
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.ResultActions;

@IntegrationTest
class PaymentPinIT {

    private static final String WRONG_PIN = "1357";

    @Autowired
    private TestApi api;

    @Autowired
    private GatewaySimulator gateway;

    @Autowired
    private TestUsers users;

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private AuthResponse customer;
    private String token;
    private UUID merchantId;

    @BeforeEach
    void setUp() throws Exception {
        customer = users.customerWithoutPin();
        token = customer.accessToken();
        merchantId = users.merchant().user().merchantId();
        gateway.fundWallet(token, 50_000);
    }

    @Test
    void paymentsNeedAPinAndTheHashIsAllThatIsStored() throws Exception {
        api.get("/api/v1/wallet/pin", token)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.set").value(false));
        pay(TestUsers.PIN)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("PIN_NOT_SET"));
        assertThat(merchantPayments()).isZero();

        setPin(TestUsers.PIN, null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.set").value(true))
                .andExpect(jsonPath("$.attemptsLeft").value(5));

        String hash = jdbc.queryForObject("select pin_hash from payment_pins where user_id = ?", String.class,
                customer.user().id());
        assertThat(hash).startsWith("hmac-sha256$").doesNotContain(TestUsers.PIN);
        pay(TestUsers.PIN).andExpect(status().isCreated()).andExpect(jsonPath("$.status").value("SUCCEEDED"));
    }

    @Test
    void anOlderBcryptPinStillWorksAndIsUpgradedOnTheFirstRightPin() throws Exception {
        setPin(TestUsers.PIN, null).andExpect(status().isOk());
        jdbc.update("update payment_pins set pin_hash = ? where user_id = ?", passwordEncoder.encode(TestUsers.PIN),
                customer.user().id());

        pay(WRONG_PIN).andExpect(status().isUnprocessableEntity());
        assertThat(storedHash()).startsWith("$2");

        pay(TestUsers.PIN).andExpect(status().isCreated()).andExpect(jsonPath("$.status").value("SUCCEEDED"));
        assertThat(storedHash()).startsWith("hmac-sha256$");
        api.get("/api/v1/wallet/pin", token).andExpect(jsonPath("$.attemptsLeft").value(5));
        pay(TestUsers.PIN).andExpect(status().isCreated());
    }

    @Test
    void weakAndMalformedPinsAreRefused() throws Exception {
        for (String weak : List.of("1111", "1234", "9876", "0123")) {
            setPin(weak, null)
                    .andExpect(status().isUnprocessableEntity())
                    .andExpect(jsonPath("$.code").value("WEAK_PIN"));
        }
        setPin("12a4", null)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors[0].field").value("pin"));
        pay("25").andExpect(status().isBadRequest());
    }

    @Test
    void wrongPinsCountDownThenLockAndNothingIsCharged() throws Exception {
        setPin(TestUsers.PIN, null).andExpect(status().isOk());

        pay(WRONG_PIN)
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("INCORRECT_PIN"))
                .andExpect(jsonPath("$.message").value("Incorrect PIN. 4 attempts left"));
        for (int attempt = 0; attempt < 3; attempt++) {
            pay(WRONG_PIN).andExpect(status().isUnprocessableEntity());
        }
        pay(WRONG_PIN)
                .andExpect(status().isLocked())
                .andExpect(jsonPath("$.code").value("PIN_LOCKED"))
                .andExpect(jsonPath("$.message").value("Too many wrong PINs. Try again in 15 minutes"));
        pay(TestUsers.PIN).andExpect(status().isLocked());

        api.get("/api/v1/wallet/pin", token)
                .andExpect(jsonPath("$.attemptsLeft").value(0))
                .andExpect(jsonPath("$.lockedUntil").isNotEmpty());
        assertThat(merchantPayments()).isZero();
        assertThat(api.walletBalance(token)).isEqualTo(50_000);

        jdbc.update("update payment_pins set locked_until = now() - interval '1 second' where user_id = ?",
                customer.user().id());
        pay(TestUsers.PIN).andExpect(status().isCreated());
        api.get("/api/v1/wallet/pin", token).andExpect(jsonPath("$.attemptsLeft").value(5));
    }

    @Test
    void changingThePinNeedsTheCurrentOne() throws Exception {
        setPin(TestUsers.PIN, null).andExpect(status().isOk());

        setPin("4071", null)
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("INCORRECT_PIN"));
        setPin("4071", WRONG_PIN)
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.message").value("Incorrect PIN. 4 attempts left"));
        setPin("4071", TestUsers.PIN)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.attemptsLeft").value(5));

        pay(TestUsers.PIN).andExpect(status().isUnprocessableEntity());
        pay("4071").andExpect(status().isCreated());
    }

    @Test
    void parallelGuessesCannotGetPastTheLimit() throws Exception {
        setPin(TestUsers.PIN, null).andExpect(status().isOk());
        int guesses = 12;
        ExecutorService pool = Executors.newFixedThreadPool(guesses);
        CountDownLatch start = new CountDownLatch(1);
        List<Future<Integer>> results = new ArrayList<>();
        for (int i = 0; i < guesses; i++) {
            String guess = String.format("%04d", 3000 + i * 7);
            results.add(pool.submit(() -> {
                start.await();
                return pay(guess).andReturn().getResponse().getStatus();
            }));
        }
        start.countDown();
        List<Integer> statuses = new ArrayList<>();
        for (Future<Integer> result : results) {
            statuses.add(result.get());
        }
        pool.shutdown();

        assertThat(statuses).filteredOn(code -> code == 422).hasSize(4);
        assertThat(statuses).filteredOn(code -> code == 423).hasSize(guesses - 4);
        Integer counted = jdbc.queryForObject("select failed_attempts from payment_pins where user_id = ?",
                Integer.class, customer.user().id());
        assertThat(counted).isEqualTo(5);
        assertThat(merchantPayments()).isZero();
    }

    private ResultActions pay(String pin) throws Exception {
        return api.post("/api/v1/payments", token,
                Map.of("merchantId", merchantId, "amountPaise", 10_000, "pin", pin));
    }

    private ResultActions setPin(String pin, String currentPin) throws Exception {
        Map<String, String> body = currentPin == null ? Map.of("pin", pin) : Map.of("pin", pin, "currentPin", currentPin);
        return api.post("/api/v1/wallet/pin", token, body);
    }

    private String storedHash() {
        return jdbc.queryForObject("select pin_hash from payment_pins where user_id = ?", String.class,
                customer.user().id());
    }

    private long merchantPayments() {
        Long count = jdbc.queryForObject("select count(*) from payments where merchant_id = ?", Long.class,
                merchantId);
        return count == null ? 0 : count;
    }
}
