package com.genzpay.appconfig.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "banners")
public class Banner {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, length = 60)
    private String title;

    @Column(nullable = false, length = 120)
    private String body;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private BannerArt art;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private BannerTone tone;

    @Column(name = "cta_label", length = 30)
    private String ctaLabel;

    @Enumerated(EnumType.STRING)
    @Column(name = "cta_target", length = 20)
    private BannerTarget ctaTarget;

    @Column(name = "image_url", length = 500)
    private String imageUrl;

    @Column(name = "image_id")
    private UUID imageId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private BannerPlacement placement;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private BannerAudience audience;

    @Column(nullable = false)
    private int priority;

    @Column(nullable = false)
    private boolean active;

    @Column(name = "starts_at")
    private Instant startsAt;

    @Column(name = "ends_at")
    private Instant endsAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @Column(name = "updated_by_user_id")
    private UUID updatedByUserId;

    protected Banner() {
    }

    public static Banner create(BannerContent content, UUID actorUserId, Instant now) {
        Banner banner = new Banner();
        banner.createdAt = now;
        banner.apply(content, actorUserId, now);
        return banner;
    }

    public void apply(BannerContent content, UUID actorUserId, Instant now) {
        this.title = content.title();
        this.body = content.body();
        this.art = content.art();
        this.tone = content.tone();
        this.ctaLabel = content.ctaLabel();
        this.ctaTarget = content.ctaTarget();
        this.imageUrl = content.imageUrl();
        this.imageId = content.imageId();
        this.placement = content.placement();
        this.audience = content.audience();
        this.priority = content.priority();
        this.active = content.active();
        this.startsAt = content.startsAt();
        this.endsAt = content.endsAt();
        this.updatedByUserId = actorUserId;
        this.updatedAt = now;
    }

    public boolean isLiveAt(Instant now) {
        return active && (startsAt == null || !now.isBefore(startsAt)) && (endsAt == null || now.isBefore(endsAt));
    }

    public UUID getId() {
        return id;
    }

    public String getTitle() {
        return title;
    }

    public String getBody() {
        return body;
    }

    public BannerArt getArt() {
        return art;
    }

    public BannerTone getTone() {
        return tone;
    }

    public String getCtaLabel() {
        return ctaLabel;
    }

    public BannerTarget getCtaTarget() {
        return ctaTarget;
    }

    public String getImageUrl() {
        return imageUrl;
    }

    public UUID getImageId() {
        return imageId;
    }

    public BannerPlacement getPlacement() {
        return placement;
    }

    public BannerAudience getAudience() {
        return audience;
    }

    public int getPriority() {
        return priority;
    }

    public boolean isActive() {
        return active;
    }

    public Instant getStartsAt() {
        return startsAt;
    }

    public Instant getEndsAt() {
        return endsAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
