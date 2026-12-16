package com.genzpay.payment.live;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.IOException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.redis.connection.Message;
import org.springframework.data.redis.connection.MessageListener;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

@Component
public class MerchantEventRelay implements MessageListener {

    public static final String CHANNEL = "genzpay:merchant-events";

    private static final Logger log = LoggerFactory.getLogger(MerchantEventRelay.class);

    private final StringRedisTemplate redis;
    private final ObjectMapper objectMapper;
    private final MerchantEventHub hub;

    public MerchantEventRelay(StringRedisTemplate redis, ObjectMapper objectMapper, MerchantEventHub hub) {
        this.redis = redis;
        this.objectMapper = objectMapper;
        this.hub = hub;
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT, fallbackExecution = true)
    public void publish(PaymentChanged change) {
        try {
            redis.convertAndSend(CHANNEL, objectMapper.writeValueAsString(change));
        } catch (JsonProcessingException | RuntimeException ex) {
            log.warn("Could not publish live event for payment {}", change.paymentId(), ex);
        }
    }

    @Override
    public void onMessage(Message message, byte[] pattern) {
        try {
            hub.deliver(objectMapper.readValue(message.getBody(), PaymentChanged.class));
        } catch (IOException ex) {
            log.warn("Ignoring unreadable live event", ex);
        }
    }
}
