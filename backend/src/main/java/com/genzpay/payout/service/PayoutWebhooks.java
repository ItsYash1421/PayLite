package com.genzpay.payout.service;

import com.genzpay.common.events.WebhookEvent;
import com.genzpay.common.events.WebhookEventType;
import com.genzpay.payout.domain.Payout;
import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Component;

@Component
public class PayoutWebhooks {

    private final ApplicationEventPublisher events;

    public PayoutWebhooks(ApplicationEventPublisher events) {
        this.events = events;
    }

    public void payoutCreated(Payout payout) {
        publish(payout, WebhookEventType.PAYOUT_CREATED);
    }

    public void payoutPaid(Payout payout) {
        publish(payout, WebhookEventType.PAYOUT_PAID);
    }

    private void publish(Payout payout, WebhookEventType type) {
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("payoutId", payout.getId());
        data.put("status", payout.getStatus());
        data.put("amountPaise", payout.amount().paise());
        data.put("accountLast4", payout.getAccountLast4());
        data.put("utr", payout.getUtr());
        data.put("createdAt", payout.getCreatedAt());
        data.put("paidAt", payout.getPaidAt());
        events.publishEvent(new WebhookEvent(payout.getMerchantId(), type, data));
    }
}
