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
@Table(name = "feature_flags")
public class FeatureFlag {

    @Id
    @Enumerated(EnumType.STRING)
    @Column(length = 40)
    private FeatureFlagKey key;

    @Column(nullable = false)
    private boolean enabled;

    @Column(nullable = false, length = 200)
    private String description;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @Column(name = "updated_by_user_id")
    private UUID updatedByUserId;

    protected FeatureFlag() {
    }

    public void set(boolean enabled, UUID actorUserId, Instant now) {
        this.enabled = enabled;
        this.updatedByUserId = actorUserId;
        this.updatedAt = now;
    }

    public FeatureFlagKey getKey() {
        return key;
    }

    public boolean isEnabled() {
        return enabled;
    }

    public String getDescription() {
        return description;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
