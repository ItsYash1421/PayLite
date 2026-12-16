package com.genzpay.appconfig.service;

import com.genzpay.appconfig.api.BannerSlotRequest;
import com.genzpay.appconfig.api.BannerSlotResponse;
import com.genzpay.appconfig.domain.BannerPlacement;
import com.genzpay.appconfig.domain.BannerSlot;
import com.genzpay.appconfig.repository.BannerSlotRepository;
import com.genzpay.common.error.ApiException;
import com.genzpay.common.error.ErrorCode;
import java.time.Clock;
import java.time.Instant;
import java.util.Comparator;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class BannerSlotService {

    private final BannerSlotRepository repository;
    private final Clock clock;

    public BannerSlotService(BannerSlotRepository repository, Clock clock) {
        this.repository = repository;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public Map<BannerPlacement, BannerSlot> snapshot() {
        Map<BannerPlacement, BannerSlot> slots = new EnumMap<>(BannerPlacement.class);
        repository.findAll().forEach(slot -> slots.put(slot.getPlacement(), slot));
        return slots;
    }

    @Transactional(readOnly = true)
    public List<BannerSlotResponse> list() {
        return repository.findAll().stream()
                .sorted(Comparator.comparing(BannerSlot::getPlacement))
                .map(BannerSlotResponse::from)
                .toList();
    }

    @Transactional
    public BannerSlotResponse change(BannerPlacement placement, BannerSlotRequest request, UUID actorUserId) {
        BannerSlot slot = repository.findById(placement)
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "Banner slot not found"));
        slot.change(request.layout(), request.autoAdvanceSeconds(), request.maxBanners(), actorUserId,
                Instant.now(clock));
        return BannerSlotResponse.from(repository.saveAndFlush(slot));
    }
}
