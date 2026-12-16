package com.genzpay.merchant.service;

import com.genzpay.auth.domain.User;
import com.genzpay.auth.repository.UserRepository;
import com.genzpay.merchant.api.MerchantEventResponse;
import com.genzpay.merchant.domain.MerchantEvent;
import com.genzpay.merchant.domain.MerchantEventType;
import com.genzpay.merchant.repository.MerchantEventRepository;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@Service
public class MerchantAuditLog {

    private final MerchantEventRepository eventRepository;
    private final UserRepository userRepository;

    public MerchantAuditLog(MerchantEventRepository eventRepository, UserRepository userRepository) {
        this.eventRepository = eventRepository;
        this.userRepository = userRepository;
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public void record(UUID merchantId, MerchantEventType type, UUID actorUserId, String note) {
        eventRepository.save(new MerchantEvent(merchantId, type, actorUserId, note));
    }

    @Transactional(readOnly = true)
    public List<MerchantEventResponse> history(UUID merchantId) {
        List<MerchantEvent> events = eventRepository.findByMerchantIdOrderByCreatedAtDesc(merchantId);
        Map<UUID, String> names = userRepository.findAllById(events.stream()
                        .map(MerchantEvent::getActorUserId)
                        .filter(Objects::nonNull)
                        .collect(Collectors.toSet()))
                .stream()
                .collect(Collectors.toMap(User::getId, User::getFullName, (first, second) -> first));
        return events.stream()
                .map(event -> new MerchantEventResponse(event.getType(),
                        event.getActorUserId() == null ? null : names.get(event.getActorUserId()),
                        event.getNote(), event.getCreatedAt()))
                .toList();
    }
}
