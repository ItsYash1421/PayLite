package com.genzpay.appconfig.service;

import com.genzpay.appconfig.api.BannerRequest;
import com.genzpay.appconfig.api.BannerResponse;
import com.genzpay.appconfig.api.HomeBannerResponse;
import com.genzpay.appconfig.domain.Banner;
import com.genzpay.appconfig.domain.BannerContent;
import com.genzpay.appconfig.domain.BannerPlacement;
import com.genzpay.appconfig.domain.BannerSlot;
import com.genzpay.appconfig.domain.FeatureFlagKey;
import com.genzpay.appconfig.repository.BannerRepository;
import com.genzpay.common.error.ApiException;
import com.genzpay.common.error.ErrorCode;
import java.time.Clock;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class BannerService {

    private final BannerRepository repository;
    private final FeatureFlagService flags;
    private final AudienceFactsReader audience;
    private final BannerImageService images;
    private final Clock clock;

    public BannerService(BannerRepository repository, FeatureFlagService flags, AudienceFactsReader audience,
            BannerImageService images, Clock clock) {
        this.repository = repository;
        this.flags = flags;
        this.audience = audience;
        this.images = images;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<HomeBannerResponse> forCustomer(UUID userId, Map<BannerPlacement, BannerSlot> slots) {
        boolean showHero = flags.isEnabled(FeatureFlagKey.HOME_HERO);
        boolean showStrip = flags.isEnabled(FeatureFlagKey.HOME_BANNERS);
        if (!showHero && !showStrip) {
            return List.of();
        }
        Instant now = Instant.now(clock);
        AudienceFacts facts = audience.read(userId);
        List<Banner> live = repository.findByActiveTrueOrderByPriorityDescUpdatedAtDesc().stream()
                .filter(banner -> banner.isLiveAt(now))
                .filter(banner -> facts.matches(banner.getAudience()))
                .toList();
        List<HomeBannerResponse> chosen = new ArrayList<>();
        if (showHero) {
            pick(live, BannerPlacement.HERO, limitOf(slots, BannerPlacement.HERO), chosen);
        }
        if (showStrip) {
            pick(live, BannerPlacement.STRIP, limitOf(slots, BannerPlacement.STRIP), chosen);
        }
        return chosen;
    }

    private static int limitOf(Map<BannerPlacement, BannerSlot> slots, BannerPlacement placement) {
        BannerSlot slot = slots.get(placement);
        return slot == null ? 1 : slot.shownAtMost();
    }

    private static void pick(List<Banner> live, BannerPlacement placement, int limit, List<HomeBannerResponse> into) {
        live.stream()
                .filter(banner -> banner.getPlacement() == placement)
                .limit(limit)
                .map(HomeBannerResponse::from)
                .forEach(into::add);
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

    private BannerContent validated(BannerRequest request) {
        if ((request.ctaLabel() == null) != (request.ctaTarget() == null)) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "Give both a button label and where it goes, or neither");
        }
        if (request.startsAt() != null && request.endsAt() != null && !request.endsAt().isAfter(request.startsAt())) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "The end time must be after the start time");
        }
        if (request.imageId() != null && request.imageUrl() != null) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "Use an uploaded image or an image link, not both");
        }
        if (request.imageId() != null) {
            images.requireExists(request.imageId());
        }
        BannerContent content = request.toContent();
        if (content.placement() == BannerPlacement.HERO && content.imageId() == null && content.imageUrl() == null) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "A cover banner needs an image");
        }
        return content;
    }
}
