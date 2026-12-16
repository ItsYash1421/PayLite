package com.genzpay.appconfig.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "banner_slots")
public class BannerSlot {

    @Id
    @Enumerated(EnumType.STRING)
    @Column(length = 10)
    private BannerPlacement placement;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private BannerLayout layout;

    @Column(name = "auto_advance_seconds", nullable = false)
    private int autoAdvanceSeconds;

    @Column(name = "max_banners", nullable = false)
    private int maxBanners;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @Column(name = "updated_by_user_id")
    private UUID updatedByUserId;

    protected BannerSlot() {
    }

    public void change(BannerLayout layout, int autoAdvanceSeconds, int maxBanners, UUID actorUserId, Instant now) {
        this.layout = layout;
        this.autoAdvanceSeconds = autoAdvanceSeconds;
        this.maxBanners = maxBanners;
        this.updatedByUserId = actorUserId;
        this.updatedAt = now;
    }

    public int shownAtMost() {
        return layout == BannerLayout.SINGLE ? 1 : maxBanners;
    }

    public BannerPlacement getPlacement() {
        return placement;
    }

    public BannerLayout getLayout() {
        return layout;
    }

    public int getAutoAdvanceSeconds() {
        return autoAdvanceSeconds;
    }

    public int getMaxBanners() {
        return maxBanners;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
