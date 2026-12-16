package com.genzpay.appconfig;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.genzpay.support.IntegrationTest;
import com.genzpay.support.TestApi;
import com.genzpay.support.TestUsers;
import java.awt.Color;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import javax.imageio.ImageIO;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;

@IntegrationTest
class BannerImagesIT {

    @Autowired
    private TestApi api;

    @Autowired
    private TestUsers users;

    @Autowired
    private MockMvc mvc;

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
        for (String flag : List.of("HOME_HERO", "HOME_BANNERS")) {
            api.put("/api/v1/admin/flags/" + flag, admin, Map.of("enabled", true)).andExpect(status().isOk());
        }
        for (String id : createdBanners) {
            api.delete("/api/v1/admin/banners/" + id, admin);
        }
    }

    @Test
    void newCustomerGetsLaunchCoversAndStripsWithServedImages() throws Exception {
        JsonNode banners = api.json(api.get("/api/v1/app/config", customer)).get("banners");

        List<String> heroes = titlesFor(banners, "HERO");
        assertThat(heroes).containsExactly("Coins on every payment", "Pay any shop in one scan",
                "Top up your wallet in seconds");
        assertThat(titlesFor(banners, "STRIP")).contains("Pay your first shop", "Coins become cash");
        banners.forEach(banner -> assertThat(banner.get("imageUrl").asText()).startsWith("/api/v1/banner-images/"));
    }

    @Test
    void imagesAreServedWithoutSignInAndCachedForever() throws Exception {
        String path = api.json(api.get("/api/v1/app/config", customer)).get("banners").get(0).get("imageUrl").asText();

        String etag = mvc.perform(MockMvcRequestBuilders.get(path))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.CONTENT_TYPE, "image/jpeg"))
                .andExpect(header().string(HttpHeaders.CACHE_CONTROL, "max-age=31536000, public, immutable"))
                .andReturn().getResponse().getHeader(HttpHeaders.ETAG);

        mvc.perform(MockMvcRequestBuilders.get(path).header(HttpHeaders.IF_NONE_MATCH, etag))
                .andExpect(status().isNotModified());
        mvc.perform(MockMvcRequestBuilders.get("/api/v1/banner-images/" + UUID.randomUUID()))
                .andExpect(status().isNotFound());
    }

    @Test
    void adminUploadsAnImageOnceAndTheSameBytesReturnTheSameImage() throws Exception {
        byte[] png = png(Color.MAGENTA);
        String name = "Diwali cover " + UUID.randomUUID().toString().substring(0, 6);

        JsonNode first = api.json(api.postBytes("/api/v1/admin/banner-images?name=" + name, admin, png,
                        MediaType.IMAGE_PNG)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.contentType").value("image/png"))
                .andExpect(jsonPath("$.width").value(30))
                .andExpect(jsonPath("$.height").value(20)));
        JsonNode again = api.json(api.postBytes("/api/v1/admin/banner-images?name=Other " + name, admin, png,
                MediaType.IMAGE_PNG).andExpect(status().isCreated()));

        assertThat(again.get("id").asText()).isEqualTo(first.get("id").asText());
        assertThat(api.json(api.get("/api/v1/admin/banner-images", admin)).findValuesAsText("name")).contains(name);
        api.postBytes("/api/v1/admin/banner-images?name=" + name, admin, png(Color.CYAN), MediaType.IMAGE_PNG)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("IMAGE_NAME_TAKEN"));
    }

    @Test
    void uploadsThatAreNotImagesOrTooLargeAreRefused() throws Exception {
        api.postBytes("/api/v1/admin/banner-images?name=Fake", admin, "not an image".getBytes(), MediaType.IMAGE_PNG)
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("IMAGE_NOT_ACCEPTED"));
        byte[] huge = new byte[1_048_577];
        huge[0] = (byte) 0xFF;
        huge[1] = (byte) 0xD8;
        huge[2] = (byte) 0xFF;
        api.postBytes("/api/v1/admin/banner-images?name=Huge", admin, huge, MediaType.IMAGE_JPEG)
                .andExpect(status().isUnprocessableEntity());
        api.postBytes("/api/v1/admin/banner-images?name=Sneaky", customer, png(Color.RED), MediaType.IMAGE_PNG)
                .andExpect(status().isForbidden());
    }

    @Test
    void aCoverNeedsAnImageThatExists() throws Exception {
        api.post("/api/v1/admin/banners", admin, banner("No art", "HERO", null)).andExpect(status().isBadRequest());
        api.post("/api/v1/admin/banners", admin, banner("Ghost art", "HERO", UUID.randomUUID().toString()))
                .andExpect(status().isBadRequest());
    }

    @Test
    void anUploadedCoverReachesCustomersFirst() throws Exception {
        String imageId = api.json(api.postBytes("/api/v1/admin/banner-images?name=Sale " + UUID.randomUUID(), admin,
                png(Color.ORANGE), MediaType.IMAGE_PNG)).get("id").asText();
        JsonNode created = api.json(api.post("/api/v1/admin/banners", admin, banner("Flash sale", "HERO", imageId))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.imagePath").value("/api/v1/banner-images/" + imageId)));
        createdBanners.add(created.get("id").asText());

        JsonNode first = api.json(api.get("/api/v1/app/config", customer)).get("banners").get(0);

        assertThat(first.get("title").asText()).isEqualTo("Flash sale");
        assertThat(first.get("placement").asText()).isEqualTo("HERO");
        assertThat(first.get("imageUrl").asText()).isEqualTo("/api/v1/banner-images/" + imageId);
    }

    @Test
    void coverAndStripHaveTheirOwnFlags() throws Exception {
        api.put("/api/v1/admin/flags/HOME_HERO", admin, Map.of("enabled", false)).andExpect(status().isOk());

        JsonNode withoutHero = api.json(api.get("/api/v1/app/config", customer));

        assertThat(titlesFor(withoutHero.get("banners"), "HERO")).isEmpty();
        assertThat(titlesFor(withoutHero.get("banners"), "STRIP")).isNotEmpty();
        assertThat(withoutHero.get("flags").get("HOME_HERO").asBoolean()).isFalse();

        api.put("/api/v1/admin/flags/HOME_BANNERS", admin, Map.of("enabled", false)).andExpect(status().isOk());

        assertThat(api.json(api.get("/api/v1/app/config", customer)).get("banners").size()).isZero();
    }

    private static Map<String, Object> banner(String title, String placement, String imageId) {
        Map<String, Object> body = new HashMap<>();
        body.put("title", title);
        body.put("body", "Today only");
        body.put("art", "GIFT");
        body.put("tone", "AMBER");
        body.put("audience", "EVERYONE");
        body.put("priority", 900);
        body.put("placement", placement);
        if (imageId != null) {
            body.put("imageId", imageId);
        }
        return body;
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

    private static byte[] png(Color color) throws Exception {
        BufferedImage image = new BufferedImage(30, 20, BufferedImage.TYPE_INT_RGB);
        var graphics = image.createGraphics();
        graphics.setColor(color);
        graphics.fillRect(0, 0, 30, 20);
        graphics.dispose();
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        ImageIO.write(image, "png", out);
        return out.toByteArray();
    }
}
