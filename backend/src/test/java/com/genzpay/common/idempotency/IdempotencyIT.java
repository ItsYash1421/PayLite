package com.genzpay.common.idempotency;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.genzpay.support.IntegrationTest;
import com.genzpay.support.TestUsers;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;

@IntegrationTest
class IdempotencyIT {

    private static final String SIGNUP = "/api/v1/auth/signup";

    @Autowired
    private MockMvc mvc;

    @Autowired
    private TestRestTemplate rest;

    @Autowired
    private JdbcTemplate jdbc;

    @Test
    void repeatedRequestReplaysTheFirstResponseWithoutRunningAgain() throws Exception {
        String key = UUID.randomUUID().toString();
        String email = TestUsers.uniqueEmail();
        String body = signupBody(email, "Meera");

        MvcResult first = signup(key, body)
                .andExpect(status().isCreated())
                .andExpect(header().doesNotExist(IdempotencyFilter.REPLAYED_HEADER))
                .andReturn();
        signup(key, body)
                .andExpect(status().isCreated())
                .andExpect(header().string(IdempotencyFilter.REPLAYED_HEADER, "true"))
                .andExpect(content().string(first.getResponse().getContentAsString()));

        assertThat(usersWithEmail(email)).isEqualTo(1);
    }

    @Test
    void sameKeyWithADifferentBodyIsRejected() throws Exception {
        String key = UUID.randomUUID().toString();
        signup(key, signupBody(TestUsers.uniqueEmail(), "First")).andExpect(status().isCreated());

        String otherEmail = TestUsers.uniqueEmail();
        signup(key, signupBody(otherEmail, "Second"))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("IDEMPOTENCY_KEY_REUSED"));
        assertThat(usersWithEmail(otherEmail)).isZero();
    }

    @Test
    void writeWithoutAKeyIsRejectedBeforeItRuns() throws Exception {
        String email = TestUsers.uniqueEmail();
        mvc.perform(post(SIGNUP).contentType(MediaType.APPLICATION_JSON).content(signupBody(email, "Nokey")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("IDEMPOTENCY_KEY_REQUIRED"));

        assertThat(usersWithEmail(email)).isZero();
    }

    @Test
    void oversizedKeyIsRejected() throws Exception {
        signup("k".repeat(256), signupBody(TestUsers.uniqueEmail(), "Long"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("IDEMPOTENCY_KEY_INVALID"));
    }

    @Test
    void parallelRetriesWithOneKeyCreateExactlyOneUser() throws Exception {
        String key = UUID.randomUUID().toString();
        String email = TestUsers.uniqueEmail();
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.set(IdempotencyFilter.KEY_HEADER, key);
        HttpEntity<String> request = new HttpEntity<>(signupBody(email, "Racer"), headers);

        int attempts = 20;
        ExecutorService pool = Executors.newFixedThreadPool(attempts);
        CountDownLatch start = new CountDownLatch(1);
        List<Future<ResponseEntity<String>>> futures = new ArrayList<>();
        for (int i = 0; i < attempts; i++) {
            futures.add(pool.submit(() -> {
                start.await();
                return rest.postForEntity(SIGNUP, request, String.class);
            }));
        }
        start.countDown();
        List<Integer> statuses = new ArrayList<>();
        for (Future<ResponseEntity<String>> future : futures) {
            statuses.add(future.get().getStatusCode().value());
        }
        pool.shutdown();

        assertThat(statuses).containsOnly(201, 409).contains(201);
        assertThat(usersWithEmail(email)).isEqualTo(1);
    }

    private ResultActions signup(String key, String body) throws Exception {
        return mvc.perform(post(SIGNUP)
                .header(IdempotencyFilter.KEY_HEADER, key)
                .contentType(MediaType.APPLICATION_JSON)
                .content(body));
    }

    private Integer usersWithEmail(String email) {
        return jdbc.queryForObject("select count(*) from users where email = ?", Integer.class, email);
    }

    private static String signupBody(String email, String name) {
        return """
                {"email":"%s","password":"%s","fullName":"%s"}
                """.formatted(email, TestUsers.PASSWORD, name);
    }
}
