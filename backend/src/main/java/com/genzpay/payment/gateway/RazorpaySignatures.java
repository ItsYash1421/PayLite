package com.genzpay.payment.gateway;

import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.util.HexFormat;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.stereotype.Component;

@Component
public class RazorpaySignatures {

    private static final String ALGORITHM = "HmacSHA256";

    private final GatewayProperties.Razorpay properties;

    public RazorpaySignatures(GatewayProperties properties) {
        this.properties = properties.razorpay();
    }

    public boolean isValidWebhook(byte[] body, String signature) {
        return matches(properties.webhookSecret(), body, signature);
    }

    public boolean isValidCheckout(String orderId, String gatewayPaymentId, String signature) {
        byte[] payload = (orderId + "|" + gatewayPaymentId).getBytes(StandardCharsets.UTF_8);
        return matches(properties.keySecret(), payload, signature);
    }

    public static String sign(String secret, byte[] payload) {
        try {
            Mac mac = Mac.getInstance(ALGORITHM);
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), ALGORITHM));
            return HexFormat.of().formatHex(mac.doFinal(payload));
        } catch (GeneralSecurityException ex) {
            throw new IllegalStateException("HmacSHA256 is not available", ex);
        }
    }

    private static boolean matches(String secret, byte[] payload, String signature) {
        if (secret == null || secret.isBlank() || signature == null || signature.isBlank()) {
            return false;
        }
        byte[] expected = sign(secret, payload).getBytes(StandardCharsets.UTF_8);
        return MessageDigest.isEqual(expected, signature.trim().toLowerCase().getBytes(StandardCharsets.UTF_8));
    }
}
