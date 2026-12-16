package com.genzpay.webhook.service;

import com.genzpay.webhook.domain.AttemptResult;
import java.io.IOException;
import java.net.ConnectException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.net.http.HttpTimeoutException;
import java.util.Map;
import org.springframework.stereotype.Component;

@Component
public class WebhookSender {

    private static final String USER_AGENT = "GenzPay-Webhooks/1.0";

    private final HttpClient client;
    private final WebhookProperties properties;

    public WebhookSender(WebhookProperties properties) {
        this.properties = properties;
        this.client = HttpClient.newBuilder()
                .connectTimeout(properties.connectTimeout())
                .followRedirects(HttpClient.Redirect.NEVER)
                .build();
    }

    public AttemptResult send(String url, Map<String, String> headers, String body) {
        HttpRequest.Builder request = HttpRequest.newBuilder(URI.create(url))
                .timeout(properties.requestTimeout())
                .header("Content-Type", "application/json")
                .header("User-Agent", USER_AGENT)
                .POST(HttpRequest.BodyPublishers.ofString(body));
        headers.forEach(request::header);
        long started = System.nanoTime();
        try {
            HttpResponse<String> response = client.send(request.build(), HttpResponse.BodyHandlers.ofString());
            return new AttemptResult(response.statusCode(), null, elapsed(started), response.body());
        } catch (HttpTimeoutException ex) {
            return failure("No answer within " + properties.requestTimeout().toSeconds() + " seconds", started);
        } catch (ConnectException ex) {
            return failure("Could not connect to the endpoint", started);
        } catch (IOException ex) {
            return failure("Request failed: " + ex.getClass().getSimpleName(), started);
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            return failure("Sending was interrupted", started);
        }
    }

    private static AttemptResult failure(String error, long started) {
        return new AttemptResult(null, error, elapsed(started), null);
    }

    private static long elapsed(long started) {
        return (System.nanoTime() - started) / 1_000_000;
    }
}
