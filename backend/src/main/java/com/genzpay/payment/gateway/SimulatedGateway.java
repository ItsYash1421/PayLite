package com.genzpay.payment.gateway;

import com.genzpay.common.money.Money;
import java.util.HexFormat;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ThreadLocalRandom;

public class SimulatedGateway implements PaymentGateway {

    private static final String ORDER_PREFIX = "order_sim_";

    private final String keyId;
    private final Map<String, GatewayPayment> seen = new ConcurrentHashMap<>();
    private final Set<String> unknown = ConcurrentHashMap.newKeySet();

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
        GatewayPayment payment = seen.getOrDefault(gatewayPaymentId,
                new GatewayPayment(gatewayPaymentId, null, amount.paise(), GatewayPayment.CAPTURED));
        remember(payment);
        return payment;
    }

    @Override
    public Optional<GatewayPayment> fetchPayment(String gatewayPaymentId) {
        return Optional.ofNullable(seen.get(gatewayPaymentId));
    }

    @Override
    public boolean canLookUp(String gatewayPaymentId) {
        return seen.containsKey(gatewayPaymentId) || unknown.contains(gatewayPaymentId);
    }

    public void remember(GatewayPayment payment) {
        seen.put(payment.id(), payment);
    }

    public void markUnknown(String gatewayPaymentId) {
        unknown.add(gatewayPaymentId);
    }
}
