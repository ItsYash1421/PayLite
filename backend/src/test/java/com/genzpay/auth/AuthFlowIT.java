package com.genzpay.auth;

import static org.hamcrest.Matchers.hasItem;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.genzpay.common.idempotency.IdempotencyFilter;
import com.genzpay.support.IntegrationTest;
import com.genzpay.support.TestUsers;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

@IntegrationTest
class AuthFlowIT {

    @Autowired
    private MockMvc mvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void customerSignsUpLogsInAndSeesAnEmptyWallet() throws Exception {
        String email = TestUsers.uniqueEmail();
        signup("""
                {"email":"%s","password":"%s","fullName":"Riya Sharma"}
                """.formatted(email, TestUsers.PASSWORD))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.user.role").value("CUSTOMER"))
                .andExpect(jsonPath("$.tokenType").value("Bearer"));

        String token = login(email.toUpperCase(), TestUsers.PASSWORD)
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        String bearer = "Bearer " + objectMapper.readTree(token).get("accessToken").asText();

        mvc.perform(get("/api/v1/wallet").header(HttpHeaders.AUTHORIZATION, bearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.balancePaise").value(0))
                .andExpect(jsonPath("$.balanceDisplay").value("₹0.00"))
                .andExpect(jsonPath("$.currency").value("INR"));
        mvc.perform(get("/api/v1/auth/me").header(HttpHeaders.AUTHORIZATION, bearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(email));
    }

    @Test
    void merchantSignupCreatesAdminWhoCannotOpenAWallet() throws Exception {
        String body = signup("""
                {"email":"%s","password":"%s","fullName":"Arjun Mehta","type":"MERCHANT","businessName":"Chai Point"}
                """.formatted(TestUsers.uniqueEmail(), TestUsers.PASSWORD))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.user.role").value("MERCHANT_ADMIN"))
                .andExpect(jsonPath("$.user.merchantId").isNotEmpty())
                .andReturn().getResponse().getContentAsString();
        JsonNode auth = objectMapper.readTree(body);

        mvc.perform(get("/api/v1/wallet").header(HttpHeaders.AUTHORIZATION,
                        "Bearer " + auth.get("accessToken").asText()))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("FORBIDDEN"));
    }

    @Test
    void merchantSignupNeedsABusinessName() throws Exception {
        signup("""
                {"email":"%s","password":"%s","fullName":"No Shop","type":"MERCHANT"}
                """.formatted(TestUsers.uniqueEmail(), TestUsers.PASSWORD))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"));
    }

    @Test
    void duplicateEmailIsRejectedWhateverTheCase() throws Exception {
        String email = TestUsers.uniqueEmail();
        String template = """
                {"email":"%s","password":"%s","fullName":"Twin"}
                """;
        signup(template.formatted(email, TestUsers.PASSWORD)).andExpect(status().isCreated());

        signup(template.formatted(email.toUpperCase(), TestUsers.PASSWORD))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("EMAIL_TAKEN"));
    }

    @Test
    void invalidSignupReturnsFieldErrors() throws Exception {
        signup("""
                {"email":"not-an-email","password":"short","fullName":""}
                """)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"))
                .andExpect(jsonPath("$.fieldErrors[*].field").value(hasItem("email")))
                .andExpect(jsonPath("$.fieldErrors[*].field").value(hasItem("password")))
                .andExpect(jsonPath("$.fieldErrors[*].field").value(hasItem("fullName")));
    }

    @Test
    void wrongPasswordIsRejected() throws Exception {
        String email = TestUsers.uniqueEmail();
        signup("""
                {"email":"%s","password":"%s","fullName":"Kabir"}
                """.formatted(email, TestUsers.PASSWORD)).andExpect(status().isCreated());

        login(email, "wrong-password")
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("INVALID_CREDENTIALS"));
    }

    @Test
    void protectedEndpointsNeedAValidToken() throws Exception {
        mvc.perform(get("/api/v1/wallet"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("UNAUTHENTICATED"))
                .andExpect(jsonPath("$.path").value("/api/v1/wallet"));
        mvc.perform(get("/api/v1/wallet").header(HttpHeaders.AUTHORIZATION, "Bearer forged.token.value"))
                .andExpect(status().isUnauthorized());
    }

    private ResultActions signup(String json) throws Exception {
        return mvc.perform(post("/api/v1/auth/signup")
                .header(IdempotencyFilter.KEY_HEADER, UUID.randomUUID().toString())
                .contentType(MediaType.APPLICATION_JSON)
                .content(json));
    }

    private ResultActions login(String email, String password) throws Exception {
        return mvc.perform(post("/api/v1/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"email":"%s","password":"%s"}
                        """.formatted(email, password)));
    }
}
