package com.genzpay.webhook.service;

import com.genzpay.common.error.ApiException;
import com.genzpay.common.error.ErrorCode;
import java.net.URI;
import java.net.URISyntaxException;
import java.util.Locale;
import java.util.regex.Pattern;

public final class WebhookUrls {

    public static final int MAX_LENGTH = 500;

    private static final Pattern PRIVATE_HOST = Pattern.compile(
            "^(localhost|.*\\.localhost|.*\\.local|.*\\.internal|0\\.0\\.0\\.0|127\\..*|10\\..*|192\\.168\\..*"
                    + "|169\\.254\\..*|172\\.(1[6-9]|2\\d|3[01])\\..*|\\[.*\\])$");

    private WebhookUrls() {
    }

    public static String check(String url, boolean allowPrivate) {
        if (url == null || url.isBlank() || url.length() > MAX_LENGTH) {
            throw invalid("Give a URL of at most " + MAX_LENGTH + " characters");
        }
        URI uri;
        try {
            uri = new URI(url.trim());
        } catch (URISyntaxException ex) {
            throw invalid("This is not a valid URL");
        }
        String scheme = uri.getScheme() == null ? "" : uri.getScheme().toLowerCase(Locale.ROOT);
        String host = uri.getHost() == null ? "" : uri.getHost().toLowerCase(Locale.ROOT);
        if (host.isEmpty() || uri.getUserInfo() != null || uri.getFragment() != null) {
            throw invalid("Give a full URL like https://example.com/webhooks");
        }
        if (allowPrivate) {
            if (!scheme.equals("https") && !scheme.equals("http")) {
                throw invalid("Use an http or https URL");
            }
        } else if (!scheme.equals("https")) {
            throw invalid("Use an https URL");
        } else if (PRIVATE_HOST.matcher(host).matches()) {
            throw invalid("Use a public address, not a private or local one");
        }
        return uri.toString();
    }

    private static ApiException invalid(String message) {
        return new ApiException(ErrorCode.INVALID_WEBHOOK_URL, message);
    }
}
