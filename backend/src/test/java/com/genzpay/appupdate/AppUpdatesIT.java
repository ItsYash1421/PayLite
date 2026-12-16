package com.genzpay.appupdate;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.genzpay.support.IntegrationTest;
import com.genzpay.support.TestApi;
import com.genzpay.support.TestUsers;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.stream.Collectors;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;

@IntegrationTest
class AppUpdatesIT {

    @Autowired
    private TestApi api;

    @Autowired
    private TestUsers users;

    @Autowired
    private MockMvc mvc;

    private String admin;
    private String runtime;

    @BeforeEach
    void setUp() {
        admin = users.platformAdmin().accessToken();
        runtime = "t" + UUID.randomUUID().toString().substring(0, 8);
    }

    @Test
    void adminUploadsMissingFilesThenPublishesAndTheAppDownloadsThemWithoutSignIn() throws Exception {
        byte[] bundle = ("bundle-" + runtime).getBytes(StandardCharsets.UTF_8);
        byte[] image = ("image-" + runtime).getBytes(StandardCharsets.UTF_8);

        JsonNode draft = api.json(api.post("/api/v1/admin/app-releases", admin,
                        release("ANDROID", false, file("index.android.bundle", bundle),
                                file("drawable-mdpi/coin.jpg", image)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("DRAFT"))
                .andExpect(jsonPath("$.label").doesNotExist()));
        assertThat(draft.get("missingFiles")).hasSize(2);
        String releaseId = draft.get("id").asText();

        api.post("/api/v1/admin/app-releases/" + releaseId + "/publish", admin, Map.of())
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("RELEASE_FILES_MISSING"));
        api.putBytes("/api/v1/admin/app-update-blobs/" + sha256(bundle), admin, image,
                        MediaType.APPLICATION_OCTET_STREAM)
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("BLOB_HASH_MISMATCH"));
        upload(bundle);
        upload(image);
        upload(image);

        api.post("/api/v1/admin/app-releases/" + releaseId + "/publish", admin, Map.of())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ACTIVE"))
                .andExpect(jsonPath("$.label").value(1))
                .andExpect(jsonPath("$.missingFiles").isEmpty());

        JsonNode latest = latest("ANDROID", null);
        assertThat(latest.get("releaseId").asText()).isEqualTo(releaseId);
        assertThat(latest.get("entryPath").asText()).isEqualTo("index.android.bundle");
        assertThat(latest.get("totalBytes").asLong()).isEqualTo(bundle.length + image.length);
        String bundleUrl = latest.get("files").findValuesAsText("url").stream()
                .filter(url -> url.endsWith(sha256(bundle))).findFirst().orElseThrow();
        mvc.perform(MockMvcRequestBuilders.get(bundleUrl))
                .andExpect(status().isOk())
                .andExpect(content().bytes(bundle))
                .andExpect(header().string(HttpHeaders.CACHE_CONTROL, "max-age=31536000, public, immutable"));
        mvc.perform(MockMvcRequestBuilders.get("/api/v1/app-updates/latest")
                        .param("platform", "IOS").param("runtimeVersion", runtime))
                .andExpect(status().isNoContent());
        api.post("/api/v1/admin/app-releases/" + releaseId + "/publish", admin, Map.of())
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("INVALID_RELEASE_STATE"));
    }

    @Test
    void rollingBackTheNewestReleaseServesThePreviousOneAndThenNothing() throws Exception {
        String first = published("IOS", false, "one");
        String second = published("IOS", false, "two");
        assertThat(latest("IOS", null).get("releaseId").asText()).isEqualTo(second);
        assertThat(latest("IOS", null).get("label").asInt()).isEqualTo(2);

        api.post("/api/v1/admin/app-releases/" + second + "/rollback", admin, Map.of())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ROLLED_BACK"));
        assertThat(latest("IOS", 2).get("releaseId").asText()).isEqualTo(first);

        api.post("/api/v1/admin/app-releases/" + first + "/rollback", admin, Map.of()).andExpect(status().isOk());
        mvc.perform(MockMvcRequestBuilders.get("/api/v1/app-updates/latest")
                        .param("platform", "IOS").param("runtimeVersion", runtime))
                .andExpect(status().isNoContent());
        api.post("/api/v1/admin/app-releases/" + first + "/rollback", admin, Map.of())
                .andExpect(status().isConflict());
    }

    @Test
    void aSkippedMandatoryReleaseKeepsTheNewestOneMandatory() throws Exception {
        published("ANDROID", true, "security fix");
        published("ANDROID", false, "copy tweak");

        assertThat(latest("ANDROID", null).get("mandatory").asBoolean()).isTrue();
        assertThat(latest("ANDROID", 0).get("mandatory").asBoolean()).isTrue();
        assertThat(latest("ANDROID", 1).get("mandatory").asBoolean()).isFalse();
    }

    @Test
    void onlyPlatformAdminsPublishAndUnsafePathsAreRefused() throws Exception {
        byte[] bundle = "x".getBytes(StandardCharsets.UTF_8);
        String customer = users.customer().accessToken();
        api.post("/api/v1/admin/app-releases", customer, release("IOS", false, file("main.jsbundle", bundle)))
                .andExpect(status().isForbidden());
        api.putBytes("/api/v1/admin/app-update-blobs/" + sha256(bundle), customer, bundle,
                MediaType.APPLICATION_OCTET_STREAM).andExpect(status().isForbidden());

        for (String path : List.of("../main.jsbundle", "/etc/passwd", "assets//a.png", "a/../b")) {
            api.post("/api/v1/admin/app-releases", admin, release("IOS", false, file(path, bundle)))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"));
        }
        Map<String, Object> wrongEntry = release("IOS", false, file("other.jsbundle", bundle));
        wrongEntry.put("entryPath", "main.jsbundle");
        api.post("/api/v1/admin/app-releases", admin, wrongEntry).andExpect(status().isBadRequest());
    }

    @Test
    void releasesPublishedAtTheSameTimeGetDistinctLabels() throws Exception {
        List<String> drafts = List.of(draftWithFiles("IOS", false, "a"), draftWithFiles("IOS", false, "b"),
                draftWithFiles("IOS", false, "c"), draftWithFiles("IOS", false, "d"));
        ExecutorService pool = Executors.newFixedThreadPool(drafts.size());
        try {
            List<Callable<Integer>> publishes = drafts.stream().<Callable<Integer>>map(id -> () -> api.json(
                    api.post("/api/v1/admin/app-releases/" + id + "/publish", admin, Map.of())
                            .andExpect(status().isOk())).get("label").asInt()).toList();
            Set<Integer> labels = pool.invokeAll(publishes).stream().map(AppUpdatesIT::await)
                    .collect(Collectors.toSet());
            assertThat(labels).containsExactlyInAnyOrder(1, 2, 3, 4);
        } finally {
            pool.shutdownNow();
        }
    }

    private String published(String platform, boolean mandatory, String body) throws Exception {
        String id = draftWithFiles(platform, mandatory, body);
        api.post("/api/v1/admin/app-releases/" + id + "/publish", admin, Map.of()).andExpect(status().isOk());
        return id;
    }

    private String draftWithFiles(String platform, boolean mandatory, String body) throws Exception {
        byte[] bundle = (body + runtime).getBytes(StandardCharsets.UTF_8);
        upload(bundle);
        return api.json(api.post("/api/v1/admin/app-releases", admin,
                release(platform, mandatory, file(entryFor(platform), bundle)))
                .andExpect(status().isCreated())).get("id").asText();
    }

    private void upload(byte[] bytes) throws Exception {
        api.putBytes("/api/v1/admin/app-update-blobs/" + sha256(bytes), admin, bytes,
                MediaType.APPLICATION_OCTET_STREAM).andExpect(status().isNoContent());
    }

    private JsonNode latest(String platform, Integer currentLabel) throws Exception {
        var request = MockMvcRequestBuilders.get("/api/v1/app-updates/latest")
                .param("platform", platform).param("runtimeVersion", runtime);
        if (currentLabel != null) {
            request.param("currentLabel", currentLabel.toString());
        }
        return api.json(mvc.perform(request).andExpect(status().isOk()));
    }

    private Map<String, Object> release(String platform, boolean mandatory, Map<String, Object>... files) {
        return new java.util.HashMap<>(Map.of("platform", platform, "runtimeVersion", runtime,
                "message", "Test release", "mandatory", mandatory,
                "entryPath", files[0].get("path"), "files", List.of(files)));
    }

    private static Map<String, Object> file(String path, byte[] bytes) {
        return Map.of("path", path, "sha256", sha256(bytes), "sizeBytes", bytes.length);
    }

    private static String entryFor(String platform) {
        return "IOS".equals(platform) ? "main.jsbundle" : "index.android.bundle";
    }

    private static String sha256(byte[] bytes) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(bytes));
        } catch (Exception ex) {
            throw new IllegalStateException(ex);
        }
    }

    private static <T> T await(Future<T> future) {
        try {
            return future.get();
        } catch (Exception ex) {
            throw new IllegalStateException(ex);
        }
    }
}
