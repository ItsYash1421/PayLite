package com.genzpay.auth.service;

import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Base64;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
public class PinHasher {

    private static final String SCHEME = "hmac-sha256";
    private static final String ALGORITHM = "HmacSHA256";
    private static final int SALT_BYTES = 16;
    private static final Base64.Encoder ENCODER = Base64.getUrlEncoder().withoutPadding();
    private static final Base64.Decoder DECODER = Base64.getUrlDecoder();

    private final SecretKeySpec pepper;
    private final PasswordEncoder legacyEncoder;
    private final SecureRandom random = new SecureRandom();

    public PinHasher(PinProperties properties, PasswordEncoder legacyEncoder) {
        this.pepper = new SecretKeySpec(properties.pepper().getBytes(StandardCharsets.UTF_8), ALGORITHM);
        this.legacyEncoder = legacyEncoder;
    }

    public String hash(String pin) {
        byte[] salt = new byte[SALT_BYTES];
        random.nextBytes(salt);
        return SCHEME + "$" + ENCODER.encodeToString(salt) + "$" + ENCODER.encodeToString(mac(salt, pin));
    }

    public boolean matches(String pin, String stored) {
        if (pin == null || stored == null) {
            return false;
        }
        if (isLegacy(stored)) {
            return legacyEncoder.matches(pin, stored);
        }
        String[] parts = stored.split("\\$");
        if (parts.length != 3 || !SCHEME.equals(parts[0])) {
            return false;
        }
        try {
            return MessageDigest.isEqual(DECODER.decode(parts[2]), mac(DECODER.decode(parts[1]), pin));
        } catch (IllegalArgumentException malformed) {
            return false;
        }
    }

    public boolean needsUpgrade(String stored) {
        return isLegacy(stored);
    }

    private static boolean isLegacy(String stored) {
        return stored.startsWith("$2");
    }

    private byte[] mac(byte[] salt, String pin) {
        try {
            Mac mac = Mac.getInstance(ALGORITHM);
            mac.init(pepper);
            mac.update(salt);
            return mac.doFinal(pin.getBytes(StandardCharsets.UTF_8));
        } catch (GeneralSecurityException impossible) {
            throw new IllegalStateException(ALGORITHM + " is not available", impossible);
        }
    }
}
