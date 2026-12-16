package com.genzpay.payment.live;

import com.genzpay.payment.service.MerchantDashboardProperties;
import java.io.IOException;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.context.event.ContextClosedEvent;
import org.springframework.context.event.EventListener;
import org.springframework.http.MediaType;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

@Component
public class MerchantEventHub {

    static final String PAYMENT_EVENT = "payment";
    static final String READY_EVENT = "ready";

    private final Map<UUID, Set<SseEmitter>> subscribers = new ConcurrentHashMap<>();
    private final MerchantDashboardProperties properties;

    public MerchantEventHub(MerchantDashboardProperties properties) {
        this.properties = properties;
    }

    public SseEmitter subscribe(UUID merchantId) {
        SseEmitter emitter = new SseEmitter(properties.streamTimeout().toMillis());
        Set<SseEmitter> merchantSubscribers = subscribers.computeIfAbsent(merchantId,
                id -> ConcurrentHashMap.newKeySet());
        merchantSubscribers.add(emitter);
        Runnable remove = () -> unsubscribe(merchantId, emitter);
        emitter.onCompletion(remove);
        emitter.onTimeout(remove);
        emitter.onError(error -> remove.run());
        send(merchantId, emitter, SseEmitter.event().name(READY_EVENT).data("{}", MediaType.APPLICATION_JSON));
        return emitter;
    }

    public void deliver(PaymentChanged change) {
        subscribers.getOrDefault(change.merchantId(), Set.of()).forEach(emitter -> send(change.merchantId(),
                emitter, SseEmitter.event().name(PAYMENT_EVENT).id(change.paymentId().toString())
                        .data(change, MediaType.APPLICATION_JSON)));
    }

    public int subscriberCount(UUID merchantId) {
        return subscribers.getOrDefault(merchantId, Set.of()).size();
    }

    @Scheduled(fixedDelayString = "${genzpay.dashboard.heartbeat-interval}")
    void heartbeat() {
        subscribers.forEach((merchantId, emitters) -> emitters.forEach(emitter ->
                send(merchantId, emitter, SseEmitter.event().comment("ping"))));
    }

    @EventListener(ContextClosedEvent.class)
    void closeAll() {
        subscribers.values().forEach(emitters -> emitters.forEach(SseEmitter::complete));
        subscribers.clear();
    }

    private void send(UUID merchantId, SseEmitter emitter, SseEmitter.SseEventBuilder event) {
        try {
            emitter.send(event);
        } catch (IOException | IllegalStateException ex) {
            unsubscribe(merchantId, emitter);
            emitter.completeWithError(ex);
        }
    }

    private void unsubscribe(UUID merchantId, SseEmitter emitter) {
        subscribers.computeIfPresent(merchantId, (id, emitters) -> {
            emitters.remove(emitter);
            return emitters.isEmpty() ? null : emitters;
        });
    }
}
