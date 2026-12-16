package com.genzpay.appconfig;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.genzpay.auth.api.AuthResponse;
import com.genzpay.support.GatewaySimulator;
import com.genzpay.support.IntegrationTest;
import com.genzpay.support.TestApi;
import com.genzpay.support.TestUsers;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

@IntegrationTest
class AppConfigIT {

    @Autowired
    private TestApi api;

    @Autowired
    private TestUsers users;

    @Autowired
    private GatewaySimulator gateway;

    private String admin;
    private String customer;
    private final List<String> createdBanners = new ArrayList<>();

    @BeforeEach
    void setUp() {
        admin = users.platformAdmin().accessToken();
        customer = users.customer().accessToken();
    }

    @AfterEach
    void restore() throws Exception {
        for (String flag : List.of("SCAN_PAY", "ADD_MONEY", "HOME_BANNERS")) {
            api.put("/api/v1/admin/flags/" + flag, admin, Map.of("enabled", true)).andExpect(status().isOk());
        }
        for (String id : createdBanners) {
            api.delete("/api/v1/admin/banners/" + id, admin);
        }
    }

    @Test
    void customerGetsEveryFlagAndTheFirstPaymentBanner() throws Exception {
        JsonNode config = api.json(api.get("/api/v1/app/config", customer).andExpect(status().isOk()));

        assertThat(config.get("flags").get("SCAN_PAY").asBoolean()).isTrue();
        assertThat(config.get("flags").get("REWARDS").asBoolean()).isTrue();
        assertThat(config.get("flags").size()).isEqualTo(7);
        assertThat(titles(config)).contains("Pay your first shop").doesNotContain("Know where it goes");
    }

    @Test
    void bannersFollowTheCustomerOnceTheyHavePaid() throws Exception {
        AuthResponse merchant = users.merchant();
        gateway.fundWallet(customer, 10_000);
        api.post("/api/v1/payments", customer, Map.of("merchantId", merchant.user().merchantId(),
                "amountPaise", 2_000, "pin", TestUsers.PIN)).andExpect(jsonPath("$.status").value("SUCCEEDED"));

        JsonNode config = api.json(api.get("/api/v1/app/config", customer));

        assertThat(titles(config)).contains("Know where it goes").doesNotContain("Pay your first shop");
    }

    @Test
    void adminPublishesABannerThatCustomersSeeAtOnce() throws Exception {
        JsonNode created = api.json(api.post("/api/v1/admin/banners", admin, banner("Diwali coins", null, null))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.active").value(true)));
        createdBanners.add(created.get("id").asText());

        assertThat(titles(api.json(api.get("/api/v1/app/config", customer)))).contains("Diwali coins");

        Map<String, Object> paused = banner("Diwali coins", null, null);
        paused.put("active", false);
        api.put("/api/v1/admin/banners/" + created.get("id").asText(), admin, paused).andExpect(status().isOk());

        assertThat(titles(api.json(api.get("/api/v1/app/config", customer)))).doesNotContain("Diwali coins");
    }

    @Test
    void bannersOutsideTheirWindowStayHidden() throws Exception {
        Instant now = Instant.now();
        JsonNode expired = api.json(api.post("/api/v1/admin/banners", admin,
                banner("Yesterday only", now.minus(2, ChronoUnit.DAYS), now.minus(1, ChronoUnit.DAYS))));
        JsonNode upcoming = api.json(api.post("/api/v1/admin/banners", admin,
                banner("Next week", now.plus(7, ChronoUnit.DAYS), null)));
        createdBanners.add(expired.get("id").asText());
        createdBanners.add(upcoming.get("id").asText());

        assertThat(titles(api.json(api.get("/api/v1/app/config", customer))))
                .doesNotContain("Yesterday only", "Next week");
    }

    @Test
    void bannerInputIsChecked() throws Exception {
        Map<String, Object> halfButton = banner("Half a button", null, null);
        halfButton.remove("ctaTarget");
        api.post("/api/v1/admin/banners", admin, halfButton)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"));

        Map<String, Object> plainHttp = banner("Plain http", null, null);
        plainHttp.put("imageUrl", "http://example.com/a.png");
        api.post("/api/v1/admin/banners", admin, plainHttp).andExpect(status().isBadRequest());

        Instant now = Instant.now();
        api.post("/api/v1/admin/banners", admin, banner("Backwards", now, now.minusSeconds(60)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void turningOffHomeBannersEmptiesTheStrip() throws Exception {
        api.put("/api/v1/admin/flags/HOME_BANNERS", admin, Map.of("enabled", false))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.enabled").value(false));

        JsonNode config = api.json(api.get("/api/v1/app/config", customer));

        config.get("banners").forEach(banner -> assertThat(banner.get("placement").asText()).isEqualTo("HERO"));
        assertThat(config.get("flags").get("HOME_BANNERS").asBoolean()).isFalse();
    }

    @Test
    void turningOffScanPayStopsNewPaymentsOnTheServer() throws Exception {
        AuthResponse merchant = users.merchant();
        gateway.fundWallet(customer, 10_000);
        api.put("/api/v1/admin/flags/SCAN_PAY", admin, Map.of("enabled", false)).andExpect(status().isOk());

        api.post("/api/v1/payments", customer, Map.of("merchantId", merchant.user().merchantId(),
                        "amountPaise", 1_000, "pin", TestUsers.PIN))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("FEATURE_DISABLED"));
        assertThat(api.walletBalance(customer)).isEqualTo(10_000);
    }

    @Test
    void turningOffAddMoneyStopsNewTopUps() throws Exception {
        api.put("/api/v1/admin/flags/ADD_MONEY", admin, Map.of("enabled", false)).andExpect(status().isOk());

        api.post("/api/v1/wallet/top-ups", customer, Map.of("amountPaise", 50_000))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("FEATURE_DISABLED"));
    }

    @Test
    void onlyThePlatformAdminManagesFlagsAndBanners() throws Exception {
        api.get("/api/v1/admin/flags", customer).andExpect(status().isForbidden());
        api.put("/api/v1/admin/flags/REWARDS", customer, Map.of("enabled", false)).andExpect(status().isForbidden());
        api.post("/api/v1/admin/banners", customer, banner("Sneaky", null, null)).andExpect(status().isForbidden());
        api.get("/api/v1/admin/flags", admin)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(7));
    }

    private static Map<String, Object> banner(String title, Instant startsAt, Instant endsAt) {
        Map<String, Object> body = new HashMap<>();
        body.put("title", title);
        body.put("body", "Test banner " + UUID.randomUUID().toString().substring(0, 8));
        body.put("art", "COINS");
        body.put("tone", "AMBER");
        body.put("ctaLabel", "See rewards");
        body.put("ctaTarget", "REWARDS");
        body.put("audience", "EVERYONE");
        body.put("priority", 500);
        if (startsAt != null) {
            body.put("startsAt", startsAt.toString());
        }
        if (endsAt != null) {
            body.put("endsAt", endsAt.toString());
        }
        return body;
    }

    private static List<String> titles(JsonNode config) {
        List<String> titles = new ArrayList<>();
        config.get("banners").forEach(banner -> titles.add(banner.get("title").asText()));
        return titles;
    }
}
