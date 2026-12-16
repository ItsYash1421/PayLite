package com.genzpay.payment.gateway;

import com.genzpay.common.money.Money;
import java.util.Optional;
import java.util.UUID;

public interface PaymentGateway {

    String name();

    String publicKeyId();

    GatewayOrder createOrder(UUID paymentId, Money amount);

    GatewayPayment captureIfAuthorized(String gatewayPaymentId, Money amount);

    Optional<GatewayPayment> fetchPayment(String gatewayPaymentId);

    default boolean canLookUp(String gatewayPaymentId) {
        return true;
    }
}
