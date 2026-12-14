package com.genzpay.webhook.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.genzpay.common.error.ApiException;
import com.genzpay.common.error.ErrorCode;
import com.genzpay.common.money.Money;
import com.genzpay.payment.gateway.RazorpaySignatures;
import com.genzpay.payment.service.TopUpService;
import com.genzpay.webhook.domain.WebhookOutcome;
import com.genzpay.webhook.repository.GatewayEventRepository;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class RazorpayWebhookService {

    private static final String PROVIDER = "razorpay";
    private static final String PAYMENT_CAPTURED = "payment.captured";
    private static final String PAYMENT_FAILED = "payment.failed";
    private static final int MAX_EVENT_ID_LENGTH = 100;

    private final RazorpaySignatures signatures;
    private final GatewayEventRepository eventRepository;
    private final TopUpService topUpService;
    private final ObjectMapper objectMapper;

    public RazorpayWebhookService(RazorpaySignatures signatures, GatewayEventRepository eventRepository,
            TopUpService topUpService, ObjectMapper objectMapper) {
        this.signatures = signatures;
        this.eventRepository = eventRepository;
        this.topUpService = topUpService;
        this.objectMapper = objectMapper;
    }

    @Transactional
    public WebhookOutcome handle(byte[] body, String signature, String eventIdHeader) {
        if (!signatures.isValidWebhook(body, signature)) {
            throw new ApiException(ErrorCode.INVALID_GATEWAY_SIGNATURE);
        }
        JsonNode root = parse(body);
        String type = root.path("event").asText("");
        JsonNode payment = root.path("payload").path("payment").path("entity");
        String eventId = eventId(eventIdHeader, type, payment);
        if (eventRepository.insertIfAbsent(eventId, PROVIDER, type, new String(body, StandardCharsets.UTF_8)) == 0) {
            return WebhookOutcome.DUPLICATE;
        }
        WebhookOutcome outcome = apply(type, payment);
        eventRepository.recordOutcome(eventId, outcome);
        return outcome;
    }

    private WebhookOutcome apply(String type, JsonNode payment) {
        String orderId = payment.path("order_id").asText(null);
        String gatewayPaymentId = payment.path("id").asText(null);
        if (orderId == null || gatewayPaymentId == null) {
            return WebhookOutcome.IGNORED;
        }
        if (PAYMENT_CAPTURED.equals(type)) {
            return outcome(topUpService.captureByOrder(orderId, gatewayPaymentId,
                    Money.ofPaise(payment.path("amount").asLong())));
        }
        if (PAYMENT_FAILED.equals(type)) {
            return outcome(topUpService.failByOrder(orderId, gatewayPaymentId,
                    payment.path("error_code").asText(null), payment.path("error_description").asText(null)));
        }
        return WebhookOutcome.IGNORED;
    }

    private static WebhookOutcome outcome(boolean knownOrder) {
        return knownOrder ? WebhookOutcome.APPLIED : WebhookOutcome.UNKNOWN_ORDER;
    }

    private JsonNode parse(byte[] body) {
        try {
            return objectMapper.readTree(body);
        } catch (IOException ex) {
            throw new ApiException(ErrorCode.MALFORMED_REQUEST, "Webhook body is not valid JSON");
        }
    }

    private static String eventId(String header, String type, JsonNode payment) {
        String id = header != null && !header.isBlank()
                ? header.trim()
                : type + ":" + payment.path("id").asText("unknown");
        return id.length() <= MAX_EVENT_ID_LENGTH ? id : id.substring(0, MAX_EVENT_ID_LENGTH);
    }
}
