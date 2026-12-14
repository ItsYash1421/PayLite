package com.genzpay.webhook.api;

import com.genzpay.webhook.service.RazorpayWebhookService;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/webhooks")
public class GatewayWebhookController {

    public static final String RAZORPAY_SIGNATURE_HEADER = "X-Razorpay-Signature";
    public static final String RAZORPAY_EVENT_ID_HEADER = "X-Razorpay-Event-Id";

    private final RazorpayWebhookService razorpayWebhookService;

    public GatewayWebhookController(RazorpayWebhookService razorpayWebhookService) {
        this.razorpayWebhookService = razorpayWebhookService;
    }

    @PostMapping("/razorpay")
    public WebhookAck razorpay(@RequestBody byte[] body,
            @RequestHeader(value = RAZORPAY_SIGNATURE_HEADER, required = false) String signature,
            @RequestHeader(value = RAZORPAY_EVENT_ID_HEADER, required = false) String eventId) {
        return new WebhookAck(razorpayWebhookService.handle(body, signature, eventId));
    }
}
