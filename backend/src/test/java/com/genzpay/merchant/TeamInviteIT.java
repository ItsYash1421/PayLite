package com.genzpay.merchant;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.genzpay.auth.api.AuthResponse;
import com.genzpay.common.idempotency.IdempotencyFilter;
import com.genzpay.support.IntegrationTest;
import com.genzpay.support.TestApi;
import com.genzpay.support.TestUsers;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

@IntegrationTest
class TeamInviteIT {

    @Autowired
    private TestUsers users;

    @Autowired
    private TestApi api;

    @Autowired
    private MockMvc mvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void invitedViewerJoinsTheMerchantAndCanOnlyRead() throws Exception {
        AuthResponse owner = users.merchant();
        String email = TestUsers.uniqueEmail();

        JsonNode created = api.json(api.post("/api/v1/merchant/team/invites", owner.accessToken(),
                        Map.of("email", email.toUpperCase()))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.invite.email").value(email))
                .andExpect(jsonPath("$.invite.role").value("MERCHANT_VIEWER"))
                .andExpect(jsonPath("$.invite.status").value("PENDING")));
        String token = created.get("token").asText();
        assertThat(token).hasSizeGreaterThan(40);

        mvc.perform(get("/api/v1/auth/invites/" + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(email))
                .andExpect(jsonPath("$.businessName").value("Chai Point"));

        JsonNode viewer = api.json(accept(token, "Priya Nair")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.user.role").value("MERCHANT_VIEWER"))
                .andExpect(jsonPath("$.user.merchantId").value(owner.user().merchantId().toString())));
        String viewerToken = viewer.get("accessToken").asText();

        api.get("/api/v1/merchant/payments", viewerToken).andExpect(status().isOk());
        api.get("/api/v1/merchant/team", viewerToken)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.members.length()").value(2))
                .andExpect(jsonPath("$.members[1].fullName").value("Priya Nair"))
                .andExpect(jsonPath("$.invites.length()").value(0));
        api.post("/api/v1/merchant/team/invites", viewerToken, Map.of("email", TestUsers.uniqueEmail()))
                .andExpect(status().isForbidden());
        api.post("/api/v1/merchant/kyc", viewerToken, TestUsers.kyc()).andExpect(status().isForbidden());

        accept(token, "Someone Else").andExpect(status().isNotFound());
        mvc.perform(get("/api/v1/auth/invites/" + token)).andExpect(status().isNotFound());
    }

    @Test
    void ownerCanRevokeAndReinviteReplacesTheOldLink() throws Exception {
        AuthResponse owner = users.merchant();
        String email = TestUsers.uniqueEmail();
        JsonNode first = api.json(api.post("/api/v1/merchant/team/invites", owner.accessToken(),
                Map.of("email", email)));
        JsonNode second = api.json(api.post("/api/v1/merchant/team/invites", owner.accessToken(),
                Map.of("email", email)));

        mvc.perform(get("/api/v1/auth/invites/" + first.get("token").asText())).andExpect(status().isNotFound());
        api.get("/api/v1/merchant/team", owner.accessToken())
                .andExpect(jsonPath("$.invites.length()").value(1))
                .andExpect(jsonPath("$.invites[0].id").value(second.at("/invite/id").asText()));

        api.post("/api/v1/merchant/team/invites/" + second.at("/invite/id").asText() + "/revoke",
                        owner.accessToken(), Map.of())
                .andExpect(status().isNoContent());
        accept(second.get("token").asText(), "Late Joiner").andExpect(status().isNotFound());
        api.get("/api/v1/merchant/team", owner.accessToken()).andExpect(jsonPath("$.invites.length()").value(0));
    }

    @Test
    void invitesAreScopedToTheirMerchantAndExistingUsersCannotBeInvited() throws Exception {
        AuthResponse owner = users.merchant();
        AuthResponse otherOwner = users.merchant();
        JsonNode created = api.json(api.post("/api/v1/merchant/team/invites", owner.accessToken(),
                Map.of("email", TestUsers.uniqueEmail())));

        api.post("/api/v1/merchant/team/invites/" + created.at("/invite/id").asText() + "/revoke",
                        otherOwner.accessToken(), Map.of())
                .andExpect(status().isNotFound());
        api.post("/api/v1/merchant/team/invites", owner.accessToken(), Map.of("email", owner.user().email()))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("EMAIL_TAKEN"));
        mvc.perform(get("/api/v1/auth/invites/not-a-real-token")).andExpect(status().isNotFound());
    }

    private ResultActions accept(String token, String fullName) throws Exception {
        return mvc.perform(post("/api/v1/auth/invites/" + token + "/accept")
                .header(IdempotencyFilter.KEY_HEADER, UUID.randomUUID().toString())
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of("fullName", fullName,
                        "password", TestUsers.PASSWORD))));
    }
}
