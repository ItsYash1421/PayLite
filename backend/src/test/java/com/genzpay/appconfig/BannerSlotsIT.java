package com.genzpay.appconfig;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.genzpay.support.IntegrationTest;
import com.genzpay.support.TestApi;
import com.genzpay.support.TestUsers;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

@IntegrationTest
class BannerSlotsIT {

    private static final Map<String, Object> HERO_DEFAULT = Map.of("layout", "CAROUSEL", "autoAdvanceSeconds", 6,
            "maxBanners", 4);
    private static final Map<String, Object> STRIP_DEFAULT = Map.of("layout", "CAROUSEL", "autoAdvanceSeconds", 5,
            "maxBanners", 6);

    @Autowired
    private TestApi api;

    @Autowired
    private TestUsers users;

    private String admin;
    private String customer;

    @BeforeEach
    void setUp() {
        admin = users.platformAdmin().accessToken();
        customer = users.customer().accessToken();
    }

    @AfterEach
    void restore() throws Exception {
        api.put("/api/v1/admin/banner-slots/HERO", admin, HERO_DEFAULT).andExpect(status().isOk());
        api.put("/api/v1/admin/banner-slots/STRIP", admin, STRIP_DEFAULT).andExpect(status().isOk());
    }

    @Test
    void appConfigCarriesEachSlotsLayoutAndOnlyTheScanCoverIsLive() throws Exception {
        JsonNode config = api.json(api.get("/api/v1/app/config", customer));

        assertThat(config.at("/slots/HERO/layout").asText()).isEqualTo("CAROUSEL");
        assertThat(config.at("/slots/HERO/autoAdvanceSeconds").asInt()).isEqualTo(6);
        assertThat(config.at("/slots/STRIP/autoAdvanceSeconds").asInt()).isEqualTo(5);
        assertThat(titlesFor(config.get("banners"), "HERO")).containsExactly("Pay any shop in one scan");
        api.get("/api/v1/admin/banner-slots", admin)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].placement").value("HERO"))
                .andExpect(jsonPath("$[0].maxBanners").value(4));
    }

    @Test
    void singleLayoutShowsOneBannerAndCarouselRespectsTheLimit() throws Exception {
        assertThat(titlesFor(config(), "STRIP")).hasSizeGreaterThan(2);

        api.put("/api/v1/admin/banner-slots/STRIP", admin,
                        Map.of("layout", "SINGLE", "autoAdvanceSeconds", 0, "maxBanners", 6))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.layout").value("SINGLE"));
        JsonNode single = api.json(api.get("/api/v1/app/config", customer));
        assertThat(titlesFor(single.get("banners"), "STRIP")).hasSize(1);
        assertThat(single.at("/slots/STRIP/layout").asText()).isEqualTo("SINGLE");

        api.put("/api/v1/admin/banner-slots/STRIP", admin,
                        Map.of("layout", "CAROUSEL", "autoAdvanceSeconds", 8, "maxBanners", 2))
                .andExpect(status().isOk());
        JsonNode two = api.json(api.get("/api/v1/app/config", customer));
        assertThat(titlesFor(two.get("banners"), "STRIP")).hasSize(2);
        assertThat(two.at("/slots/STRIP/autoAdvanceSeconds").asInt()).isEqualTo(8);
    }

    @Test
    void slotChangesAreValidatedAndAdminOnly() throws Exception {
        api.put("/api/v1/admin/banner-slots/HERO", admin,
                        Map.of("layout", "CAROUSEL", "autoAdvanceSeconds", 31, "maxBanners", 4))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"));
        api.put("/api/v1/admin/banner-slots/HERO", admin,
                        Map.of("layout", "CAROUSEL", "autoAdvanceSeconds", 5, "maxBanners", 0))
                .andExpect(status().isBadRequest());
        api.put("/api/v1/admin/banner-slots/HERO", customer, HERO_DEFAULT).andExpect(status().isForbidden());
        api.get("/api/v1/admin/banner-slots", customer).andExpect(status().isForbidden());
    }

    private JsonNode config() throws Exception {
        return api.json(api.get("/api/v1/app/config", customer)).get("banners");
    }

    private static List<String> titlesFor(JsonNode banners, String placement) {
        List<String> titles = new ArrayList<>();
        banners.forEach(banner -> {
            if (banner.get("placement").asText().equals(placement)) {
                titles.add(banner.get("title").asText());
            }
        });
        return titles;
    }
}
