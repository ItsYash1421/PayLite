package com.genzpay.payment.gateway;

import com.genzpay.common.error.ApiException;
import com.genzpay.common.error.ErrorCode;
import com.genzpay.common.money.Money;
import java.util.Map;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.MediaType;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

public class RazorpayGateway implements PaymentGateway {

    private static final Logger log = LoggerFactory.getLogger(RazorpayGateway.class);
    private static final String ORDERS_PATH = "/v1/orders";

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

    record RazorpayOrder(String id, String status) {
    }
}
