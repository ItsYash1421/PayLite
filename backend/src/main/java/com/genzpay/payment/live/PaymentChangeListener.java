package com.genzpay.payment.live;

import com.genzpay.payment.domain.Payment;
import jakarta.persistence.PostPersist;
import jakarta.persistence.PostUpdate;
import java.time.Clock;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Component;

@Component
public class PaymentChangeListener {

    private final ApplicationEventPublisher events;
    private final Clock clock;

    public PaymentChangeListener(ApplicationEventPublisher events, Clock clock) {
        this.events = events;
        this.clock = clock;
    }

    @PostPersist
    @PostUpdate
    void changed(Payment payment) {
        if (payment.getMerchantId() != null) {
            events.publishEvent(PaymentChanged.of(payment, clock.instant()));
        }
    }
}
