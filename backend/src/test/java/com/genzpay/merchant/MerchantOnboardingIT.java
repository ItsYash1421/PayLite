package com.genzpay.merchant;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasItem;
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
import org.springframework.test.web.servlet.ResultActions;

@IntegrationTest
class MerchantOnboardingIT {

    @Autowired
    private TestUsers users;

    @Autowired
    private TestApi api;

    @Autowired
    private GatewaySimulator gateway;

    private String adminToken;

    @BeforeEach
    void signInAdmin() {
        adminToken = users.platformAdmin().accessToken();
    }

    @Test
    void newMerchantStartsPendingKycAndCannotBePaid() throws Exception {
        AuthResponse merchant = users.pendingMerchant();

        api.get("/api/v1/merchant/profile", merchant.accessToken())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PENDING_KYC"))
                .andExpect(jsonPath("$.handle").doesNotExist())
                .andExpect(jsonPath("$.kyc").doesNotExist());
        payFromNewCustomer(merchant.user().merchantId(), 10_000)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("MERCHANT_NOT_ACTIVE"));
    }

    @Test
    void kycIsValidatedAndNormalised() throws Exception {
        String token = users.pendingMerchant().accessToken();

        api.post("/api/v1/merchant/kyc", token, kycBody(Map.of("pan", "ABC123", "ifsc", "HDFC1234")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"))
                .andExpect(jsonPath("$.fieldErrors[*].field", hasItem("pan")))
                .andExpect(jsonPath("$.fieldErrors[*].field", hasItem("ifsc")));

        api.post("/api/v1/merchant/kyc", token, kycBody(Map.of("pan", " abcpm1234k ", "gstin", "",
                        "accountNumber", "1234 5678 4821", "ifsc", "hdfc0001234")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UNDER_REVIEW"))
                .andExpect(jsonPath("$.kycSubmittedAt").isNotEmpty())
                .andExpect(jsonPath("$.kyc.pan").value("ABCPM1234K"))
                .andExpect(jsonPath("$.kyc.gstin").doesNotExist())
                .andExpect(jsonPath("$.kyc.accountLast4").value("4821"))
                .andExpect(jsonPath("$.kyc.bankName").value("HDFC Bank"));

        api.post("/api/v1/merchant/kyc", token, kycBody(Map.of()))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("INVALID_MERCHANT_STATE"));
    }

    @Test
    void adminApprovesMerchantWhichGetsAHandleAndQrAndCanBePaid() throws Exception {
        AuthResponse merchant = users.pendingMerchant();
        UUID merchantId = merchant.user().merchantId();
        api.post("/api/v1/merchant/kyc", merchant.accessToken(), kycBody(Map.of())).andExpect(status().isOk());

        JsonNode queue = api.json(api.get("/api/v1/admin/merchants?status=UNDER_REVIEW&size=100", adminToken)
                .andExpect(status().isOk()));
        assertThat(queue.get("items").findValuesAsText("id")).contains(merchantId.toString());

        api.get("/api/v1/admin/merchants/" + merchantId, adminToken)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.ownerName").value(TestUsers.MERCHANT_OWNER))
                .andExpect(jsonPath("$.checks[?(@.label == 'PAN type matches business type')].passed").value(true))
                .andExpect(jsonPath("$.checks[?(@.label == 'Bank account holder matches business or owner')].passed")
                        .value(true))
                .andExpect(jsonPath("$.history[0].type").value("KYC_SUBMITTED"))
                .andExpect(jsonPath("$.history[1].type").value("SIGNED_UP"));

        JsonNode approved = api.json(api.post("/api/v1/admin/merchants/" + merchantId + "/approve", adminToken,
                        Map.of())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ACTIVE"))
                .andExpect(jsonPath("$.history[0].type").value("APPROVED"))
                .andExpect(jsonPath("$.history[0].actorName").value("Test Platform Admin")));
        String handle = approved.get("handle").asText();
        assertThat(handle).matches("chaipoint\\d{4}");

        api.get("/api/v1/merchant/profile", merchant.accessToken())
                .andExpect(jsonPath("$.status").value("ACTIVE"))
                .andExpect(jsonPath("$.paymentAddress").value(handle + "@genzpay"))
                .andExpect(jsonPath("$.qrPayload").value("genzpay://pay?pa=" + handle + "%40genzpay&pn=Chai%20Point"));

        AuthResponse customer = users.customer();
        api.get("/api/v1/merchants/" + handle + "@genzpay", customer.accessToken())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(merchantId.toString()))
                .andExpect(jsonPath("$.name").value("Chai Point"));
        payFromNewCustomer(merchantId, 10_000).andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("SUCCEEDED"));

        api.post("/api/v1/admin/merchants/" + merchantId + "/approve", adminToken, Map.of())
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("INVALID_MERCHANT_STATE"));
    }

    @Test
    void rejectedMerchantSeesReasonAndCanResubmit() throws Exception {
        AuthResponse merchant = users.pendingMerchant();
        UUID merchantId = merchant.user().merchantId();
        api.post("/api/v1/merchant/kyc", merchant.accessToken(), kycBody(Map.of())).andExpect(status().isOk());

        api.post("/api/v1/admin/merchants/" + merchantId + "/reject", adminToken, Map.of("reason", " "))
                .andExpect(status().isBadRequest());
        api.post("/api/v1/admin/merchants/" + merchantId + "/reject", adminToken,
                        Map.of("reason", "Bank holder does not match"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("REJECTED"));

        api.get("/api/v1/merchant/profile", merchant.accessToken())
                .andExpect(jsonPath("$.status").value("REJECTED"))
                .andExpect(jsonPath("$.statusReason").value("Bank holder does not match"))
                .andExpect(jsonPath("$.kyc.legalName").value("Chai Point"));

        api.post("/api/v1/merchant/kyc", merchant.accessToken(), kycBody(Map.of("accountHolder", "Chai Point")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UNDER_REVIEW"))
                .andExpect(jsonPath("$.statusReason").doesNotExist());
    }

    @Test
    void suspendedMerchantStopsTakingPaymentsUntilReinstated() throws Exception {
        AuthResponse merchant = users.merchant();
        UUID merchantId = merchant.user().merchantId();
        String handle = api.json(api.get("/api/v1/merchant/profile", merchant.accessToken())).get("handle").asText();

        api.post("/api/v1/admin/merchants/" + merchantId + "/suspend", adminToken,
                        Map.of("reason", "Chargeback review"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("SUSPENDED"));
        payFromNewCustomer(merchantId, 5_000).andExpect(status().isConflict());
        api.get("/api/v1/merchants/" + handle, users.customer().accessToken()).andExpect(status().isNotFound());

        api.post("/api/v1/admin/merchants/" + merchantId + "/reinstate", adminToken, Map.of())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ACTIVE"))
                .andExpect(jsonPath("$.handle").value(handle));
        payFromNewCustomer(merchantId, 5_000).andExpect(status().isCreated());
    }

    @Test
    void onlyPlatformAdminsCanReviewAndOnlyOwnersSubmitKyc() throws Exception {
        AuthResponse merchant = users.pendingMerchant();
        UUID merchantId = merchant.user().merchantId();

        api.get("/api/v1/admin/merchants", merchant.accessToken()).andExpect(status().isForbidden());
        api.post("/api/v1/admin/merchants/" + merchantId + "/approve", users.customer().accessToken(), Map.of())
                .andExpect(status().isForbidden());
        api.post("/api/v1/merchant/kyc", adminToken, kycBody(Map.of())).andExpect(status().isForbidden());
        api.get("/api/v1/merchants/anything", merchant.accessToken()).andExpect(status().isForbidden());
    }

    private ResultActions payFromNewCustomer(UUID merchantId, long amountPaise) throws Exception {
        String customer = users.customer().accessToken();
        gateway.fundWallet(customer, amountPaise);
        return api.post("/api/v1/payments", customer, Map.of("merchantId", merchantId, "amountPaise", amountPaise,
                "pin", TestUsers.PIN));
    }

    private static Map<String, Object> kycBody(Map<String, String> overrides) {
        Map<String, Object> body = new java.util.HashMap<>(Map.of(
                "legalName", "Chai Point",
                "businessType", "PROPRIETORSHIP",
                "category", "FOOD_AND_BEVERAGES",
                "city", "Bengaluru",
                "pan", "ABCPM1234K",
                "accountHolder", TestUsers.MERCHANT_OWNER,
                "accountNumber", "123456784821",
                "ifsc", "HDFC0001234"));
        body.putAll(overrides);
        return body;
    }
}
