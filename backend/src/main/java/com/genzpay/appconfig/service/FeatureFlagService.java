package com.genzpay.appconfig.service;

import com.genzpay.appconfig.api.FeatureFlagResponse;
import com.genzpay.appconfig.domain.FeatureFlag;
import com.genzpay.appconfig.domain.FeatureFlagKey;
import com.genzpay.appconfig.repository.FeatureFlagRepository;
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
public class FeatureFlagService {

    private final FeatureFlagRepository repository;
    private final Clock clock;

    public FeatureFlagService(FeatureFlagRepository repository, Clock clock) {
        this.repository = repository;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public boolean isEnabled(FeatureFlagKey key) {
        return repository.findById(key).map(FeatureFlag::isEnabled).orElse(false);
    }

    @Transactional(readOnly = true)
    public void require(FeatureFlagKey key) {
        if (!isEnabled(key)) {
            throw new ApiException(ErrorCode.FEATURE_DISABLED);
        }
    }

    @Transactional(readOnly = true)
    public Map<FeatureFlagKey, Boolean> snapshot() {
        Map<FeatureFlagKey, Boolean> flags = new EnumMap<>(FeatureFlagKey.class);
        for (FeatureFlagKey key : FeatureFlagKey.values()) {
            flags.put(key, false);
        }
        repository.findAll().forEach(flag -> flags.put(flag.getKey(), flag.isEnabled()));
        return flags;
    }

    @Transactional(readOnly = true)
    public List<FeatureFlagResponse> list() {
        return repository.findAll().stream()
                .sorted(Comparator.comparing(FeatureFlag::getKey))
                .map(FeatureFlagResponse::from)
                .toList();
    }

    @Transactional
    public FeatureFlagResponse set(FeatureFlagKey key, boolean enabled, UUID actorUserId) {
        FeatureFlag flag = repository.findById(key)
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "Feature flag not found"));
        flag.set(enabled, actorUserId, Instant.now(clock));
        return FeatureFlagResponse.from(repository.saveAndFlush(flag));
    }
}
