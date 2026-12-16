package com.genzpay.support;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

import com.fasterxml.jackson.databind.JsonNode;
import com.genzpay.payment.gateway.GatewayPayment;
import com.genzpay.payment.gateway.GatewayProperties;
import com.genzpay.payment.gateway.PaymentGateway;
import com.genzpay.payment.gateway.RazorpaySignatures;
import com.genzpay.payment.gateway.SimulatedGateway;
import com.genzpay.webhook.api.GatewayWebhookController;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

@Component
public class GatewaySimulator {

    public static final String WEBHOOK_PATH = "/api/v1/webhooks/razorpay";

    private final MockMvc mvc;
    private final TestApi api;
    private final GatewayProperties.Razorpay razorpay;
    private final SimulatedGateway gateway;

    public GatewaySimulator(MockMvc mvc, TestApi api, GatewayProperties properties, PaymentGateway gateway) {
        this.mvc = mvc;
        this.api = api;
        this.razorpay = properties.razorpay();
        this.gateway = (SimulatedGateway) gateway;
    }

    public JsonNode startTopUp(String token, long amountPaise) throws Exception {
        return api.json(api.post("/api/v1/wallet/top-ups", token, Map.of("amountPaise", amountPaise)));
    }

    public void fundWallet(String token, long amountPaise) throws Exception {
        JsonNode topUp = startTopUp(token, amountPaise);
        deliver(captured(topUp.at("/checkout/orderId").asText(), newPaymentId(), amountPaise), newEventId());
    }

    public String captured(String orderId, String gatewayPaymentId, long amountPaise) {
        remember(new GatewayPayment(gatewayPaymentId, orderId, amountPaise, GatewayPayment.CAPTURED));
        return """
                {"entity":"event","event":"payment.captured","contains":["payment"],
                 "payload":{"payment":{"entity":{"id":"%s","amount":%d,"currency":"INR","status":"captured",
                 "order_id":"%s","method":"upi"}}}}
                """.formatted(gatewayPaymentId, amountPaise, orderId);
    }

    public void remember(GatewayPayment payment) {
        gateway.remember(payment);
    }

    public void markUnknown(String gatewayPaymentId) {
        gateway.markUnknown(gatewayPaymentId);
    }

    public String failed(String orderId, String gatewayPaymentId) {
        return """
                {"entity":"event","event":"payment.failed","contains":["payment"],
                 "payload":{"payment":{"entity":{"id":"%s","amount":100,"currency":"INR","status":"failed",
                 "order_id":"%s","error_code":"BAD_REQUEST_ERROR","error_description":"Card declined"}}}}
                """.formatted(gatewayPaymentId, orderId);
    }

    public ResultActions deliver(String payload, String eventId) throws Exception {
        return deliverSigned(payload, eventId, sign(payload));
    }

    public ResultActions deliverSigned(String payload, String eventId, String signature) throws Exception {
        return mvc.perform(post(WEBHOOK_PATH)
                .contentType(MediaType.APPLICATION_JSON)
                .header(GatewayWebhookController.RAZORPAY_SIGNATURE_HEADER, signature)
                .header(GatewayWebhookController.RAZORPAY_EVENT_ID_HEADER, eventId)
                .content(payload));
    }

    public String sign(String payload) {
        return RazorpaySignatures.sign(razorpay.webhookSecret(), payload.getBytes(StandardCharsets.UTF_8));
    }

    public String checkoutSignature(String orderId, String gatewayPaymentId) {
        return RazorpaySignatures.sign(razorpay.keySecret(),
                (orderId + "|" + gatewayPaymentId).getBytes(StandardCharsets.UTF_8));
    }

    public static String newEventId() {
        return "evt_" + UUID.randomUUID().toString().replace("-", "");
    }

    public static String newPaymentId() {
        return "pay_" + UUID.randomUUID().toString().replace("-", "").substring(0, 14);
    }
}
