package com.genzpay.support;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.genzpay.common.idempotency.IdempotencyFilter;
import java.util.UUID;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;

@Component
public class TestApi {

    private final MockMvc mvc;
    private final ObjectMapper objectMapper;

    public TestApi(MockMvc mvc, ObjectMapper objectMapper) {
        this.mvc = mvc;
        this.objectMapper = objectMapper;
    }

    public ResultActions post(String path, String token, Object body) throws Exception {
        return mvc.perform(authorised(MockMvcRequestBuilders.post(path), token)
                .header(IdempotencyFilter.KEY_HEADER, UUID.randomUUID().toString())
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(body)));
    }

    public ResultActions postBytes(String path, String token, byte[] body, MediaType type) throws Exception {
        return mvc.perform(authorised(MockMvcRequestBuilders.post(path), token)
                .header(IdempotencyFilter.KEY_HEADER, UUID.randomUUID().toString())
                .contentType(type)
                .content(body));
    }

    public ResultActions putBytes(String path, String token, byte[] body, MediaType type) throws Exception {
        return mvc.perform(authorised(MockMvcRequestBuilders.put(path), token)
                .header(IdempotencyFilter.KEY_HEADER, UUID.randomUUID().toString())
                .contentType(type)
                .content(body));
    }

    public ResultActions put(String path, String token, Object body) throws Exception {
        return mvc.perform(authorised(MockMvcRequestBuilders.put(path), token)
                .header(IdempotencyFilter.KEY_HEADER, UUID.randomUUID().toString())
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(body)));
    }

    public ResultActions delete(String path, String token) throws Exception {
        return mvc.perform(authorised(MockMvcRequestBuilders.delete(path), token)
                .header(IdempotencyFilter.KEY_HEADER, UUID.randomUUID().toString()));
    }

    public ResultActions get(String path, String token) throws Exception {
        return mvc.perform(authorised(MockMvcRequestBuilders.get(path), token));
    }

    public JsonNode json(ResultActions result) throws Exception {
        return objectMapper.readTree(result.andReturn().getResponse().getContentAsString());
    }

    public long walletBalance(String token) throws Exception {
        return json(get("/api/v1/wallet", token)).get("balancePaise").asLong();
    }

    public long merchantBalance(String token) throws Exception {
        return json(get("/api/v1/merchant/balance", token)).get("balancePaise").asLong();
    }

    private static MockHttpServletRequestBuilder authorised(MockHttpServletRequestBuilder request, String token) {
        return token == null ? request : request.header(HttpHeaders.AUTHORIZATION, "Bearer " + token);
    }
}
