package com.genzpay.appconfig.service;

import com.genzpay.appconfig.api.BannerRequest;
import com.genzpay.appconfig.api.BannerResponse;
import com.genzpay.appconfig.api.HomeBannerResponse;
import com.genzpay.appconfig.domain.Banner;
import com.genzpay.appconfig.domain.BannerContent;
import com.genzpay.appconfig.domain.FeatureFlagKey;
import com.genzpay.appconfig.repository.BannerRepository;
import com.genzpay.common.error.ApiException;
import com.genzpay.common.error.ErrorCode;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class BannerService {

    public static final int MAX_HOME_BANNERS = 6;

    private final BannerRepository repository;
    private final FeatureFlagService flags;
    private final AudienceFactsReader audience;
    private final Clock clock;

    public BannerService(BannerRepository repository, FeatureFlagService flags, AudienceFactsReader audience,
            Clock clock) {
        this.repository = repository;
        this.flags = flags;
        this.audience = audience;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<HomeBannerResponse> forCustomer(UUID userId) {
        if (!flags.isEnabled(FeatureFlagKey.HOME_BANNERS)) {
            return List.of();
        }
        Instant now = Instant.now(clock);
        AudienceFacts facts = audience.read(userId);
        return repository.findByActiveTrueOrderByPriorityDescUpdatedAtDesc().stream()
                .filter(banner -> banner.isLiveAt(now))
                .filter(banner -> facts.matches(banner.getAudience()))
                .limit(MAX_HOME_BANNERS)
                .map(HomeBannerResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<BannerResponse> list() {
        return repository.findAllByOrderByPriorityDescUpdatedAtDesc().stream().map(BannerResponse::from).toList();
    }

    @Transactional
    public BannerResponse create(BannerRequest request, UUID actorUserId) {
        BannerContent content = validated(request);
        return BannerResponse.from(repository.saveAndFlush(Banner.create(content, actorUserId, Instant.now(clock))));
    }

    @Transactional
    public BannerResponse update(UUID bannerId, BannerRequest request, UUID actorUserId) {
        BannerContent content = validated(request);
        Banner banner = find(bannerId);
        banner.apply(content, actorUserId, Instant.now(clock));
        return BannerResponse.from(repository.saveAndFlush(banner));
    }

    @Transactional
    public void delete(UUID bannerId) {
        repository.delete(find(bannerId));
    }

    private Banner find(UUID bannerId) {
        return repository.findById(bannerId)
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "Banner not found"));
    }

    private static BannerContent validated(BannerRequest request) {
        if ((request.ctaLabel() == null) != (request.ctaTarget() == null)) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "Give both a button label and where it goes, or neither");
        }
        if (request.startsAt() != null && request.endsAt() != null && !request.endsAt().isAfter(request.startsAt())) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "The end time must be after the start time");
        }
        return request.toContent();
    }
}
