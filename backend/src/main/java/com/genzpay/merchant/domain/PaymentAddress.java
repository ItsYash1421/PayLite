package com.genzpay.merchant.domain;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.Locale;

public final class PaymentAddress {

    public static final String SUFFIX = "@genzpay";
    private static final String QR_PREFIX = "genzpay://pay";

    private PaymentAddress() {
    }

    public static String of(String handle) {
        return handle == null ? null : handle + SUFFIX;
    }

    public static String qrPayload(String handle, String merchantName) {
        if (handle == null) {
            return null;
        }
        return QR_PREFIX + "?pa=" + encode(of(handle)) + "&pn=" + encode(merchantName);
    }

    public static String handleFrom(String address) {
        String trimmed = address.trim().toLowerCase(Locale.ROOT);
        return trimmed.endsWith(SUFFIX) ? trimmed.substring(0, trimmed.length() - SUFFIX.length()) : trimmed;
    }

    private static String encode(String value) {
        return URLEncoder.encode(value, StandardCharsets.UTF_8).replace("+", "%20");
    }
}
