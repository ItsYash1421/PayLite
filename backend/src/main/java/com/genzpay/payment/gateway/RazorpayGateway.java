package com.genzpay.payment.gateway;

import com.genzpay.common.error.ApiException;
import com.genzpay.common.error.ErrorCode;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.genzpay.common.money.Money;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.MediaType;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

public class RazorpayGateway implements PaymentGateway {

    private static final Logger log = LoggerFactory.getLogger(RazorpayGateway.class);
    private static final String ORDERS_PATH = "/v1/orders";
    private static final String PAYMENT_PATH = "/v1/payments/{id}";
    private static final String CAPTURE_PATH = "/v1/payments/{id}/capture";

    private final RestClient client;
    private final String keyId;

    public RazorpayGateway(RestClient client, String keyId) {
        this.client = client;
        this.keyId = keyId;
    }

    public static RestClient client(RestClient.Builder builder, GatewayProperties.Razorpay properties) {
        return builder
                .baseUrl(properties.baseUrl())
                .defaultHeaders(headers -> headers.setBasicAuth(properties.keyId(), properties.keySecret()))
                .build();
    }

    @Override
    public String name() {
        return "razorpay";
    }

    @Override
    public String publicKeyId() {
        return keyId;
    }

    @Override
    public GatewayOrder createOrder(UUID paymentId, Money amount) {
        Map<String, Object> body = Map.of(
                "amount", amount.paise(),
                "currency", Money.CURRENCY,
                "receipt", paymentId.toString(),
                "notes", Map.of("paymentId", paymentId.toString()));
        try {
            RazorpayOrder order = client.post()
                    .uri(ORDERS_PATH)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(body)
                    .retrieve()
                    .body(RazorpayOrder.class);
            if (order == null || order.id() == null) {
                throw new ApiException(ErrorCode.GATEWAY_UNAVAILABLE, "Razorpay returned no order");
            }
            return new GatewayOrder(order.id());
        } catch (RestClientException ex) {
            log.warn("Razorpay order creation failed for payment {}", paymentId, ex);
            throw new ApiException(ErrorCode.GATEWAY_UNAVAILABLE);
        }
    }

    @Override
    public GatewayPayment captureIfAuthorized(String gatewayPaymentId, Money amount) {
        try {
            RazorpayPayment payment = client.get().uri(PAYMENT_PATH, gatewayPaymentId).retrieve()
                    .body(RazorpayPayment.class);
            if (payment != null && GatewayPayment.AUTHORIZED.equals(payment.status())) {
                payment = client.post()
                        .uri(CAPTURE_PATH, gatewayPaymentId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .body(Map.of("amount", amount.paise(), "currency", Money.CURRENCY))
                        .retrieve()
                        .body(RazorpayPayment.class);
            }
            if (payment == null || payment.id() == null) {
                throw new ApiException(ErrorCode.GATEWAY_UNAVAILABLE, "Razorpay returned no payment");
            }
            return new GatewayPayment(payment.id(), payment.orderId(), payment.amount(), payment.status());
        } catch (RestClientException ex) {
            log.warn("Razorpay capture check failed for {}", gatewayPaymentId, ex);
            throw new ApiException(ErrorCode.GATEWAY_UNAVAILABLE);
        }
    }

    @Override
    public Optional<GatewayPayment> fetchPayment(String gatewayPaymentId) {
        try {
            RazorpayPayment payment = client.get().uri(PAYMENT_PATH, gatewayPaymentId).retrieve()
                    .body(RazorpayPayment.class);
            return Optional.ofNullable(payment)
                    .filter(found -> found.id() != null)
                    .map(found -> new GatewayPayment(found.id(), found.orderId(), found.amount(), found.status()));
        } catch (HttpClientErrorException.NotFound | HttpClientErrorException.BadRequest ex) {
            return Optional.empty();
        } catch (RestClientException ex) {
            log.warn("Razorpay lookup failed for {}", gatewayPaymentId, ex);
            throw new ApiException(ErrorCode.GATEWAY_UNAVAILABLE);
        }
    }

    record RazorpayOrder(String id, String status) {
    }

    record RazorpayPayment(String id, @JsonProperty("order_id") String orderId, long amount, String status) {
    }
}
