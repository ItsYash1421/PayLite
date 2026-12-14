package com.genzpay.payment.gateway;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.web.client.RestClient;

@Configuration
public class GatewayConfig {

    @Bean
    public PaymentGateway paymentGateway(GatewayProperties properties, RestClient.Builder builder) {
        GatewayProperties.Razorpay razorpay = properties.razorpay();
        if (properties.provider() == GatewayProvider.SIMULATED) {
            return new SimulatedGateway(razorpay.keyId());
        }
        if (!razorpay.isTestMode() || isBlank(razorpay.keySecret()) || isBlank(razorpay.webhookSecret())) {
            throw new IllegalStateException("Razorpay needs a " + GatewayProperties.TEST_KEY_PREFIX
                    + " key id, a key secret and a webhook secret; live keys are not allowed");
        }
        SimpleClientHttpRequestFactory requestFactory = new SimpleClientHttpRequestFactory();
        requestFactory.setConnectTimeout(razorpay.connectTimeout());
        requestFactory.setReadTimeout(razorpay.readTimeout());
        return new RazorpayGateway(RazorpayGateway.client(builder.requestFactory(requestFactory), razorpay),
                razorpay.keyId());
    }

    private static boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
}
