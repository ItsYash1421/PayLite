package com.genzpay.payment.gateway;

import com.genzpay.common.money.Money;
import java.util.HexFormat;
import java.util.UUID;
import java.util.concurrent.ThreadLocalRandom;

public class SimulatedGateway implements PaymentGateway {

    private static final String ORDER_PREFIX = "order_sim_";

    private final String keyId;

    public SimulatedGateway(String keyId) {
        this.keyId = keyId;
    }

    @Override
    public String name() {
        return "simulated";
    }

    @Override
    public String publicKeyId() {
        return keyId;
    }

    @Override
    public GatewayOrder createOrder(UUID paymentId, Money amount) {
        byte[] random = new byte[7];
        ThreadLocalRandom.current().nextBytes(random);
        return new GatewayOrder(ORDER_PREFIX + HexFormat.of().formatHex(random));
    }

    @Override
    public GatewayPayment captureIfAuthorized(String gatewayPaymentId, Money amount) {
        return new GatewayPayment(gatewayPaymentId, null, amount.paise(), GatewayPayment.CAPTURED);
    }
}
