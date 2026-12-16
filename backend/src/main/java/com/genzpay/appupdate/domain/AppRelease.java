package com.genzpay.appupdate.domain;

import com.genzpay.common.error.ApiException;
import com.genzpay.common.error.ErrorCode;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "app_releases")
public class AppRelease {

    @Id
    private UUID id;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private AppPlatform platform;

    @Column(name = "runtime_version", nullable = false, length = 20)
    private String runtimeVersion;

    private Integer label;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 12)
    private AppReleaseStatus status;

    @Column(nullable = false, length = 200)
    private String message;

    @Column(nullable = false)
    private boolean mandatory;

    @Column(name = "entry_path", nullable = false, length = 300)
    private String entryPath;

    @Column(name = "total_bytes", nullable = false)
    private long totalBytes;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "app_release_files", joinColumns = @JoinColumn(name = "release_id"))
    @OrderBy("path")
    private List<ReleaseFile> files = new ArrayList<>();

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "created_by_user_id")
    private UUID createdByUserId;

    @Column(name = "published_at")
    private Instant publishedAt;

    @Column(name = "rolled_back_at")
    private Instant rolledBackAt;

    protected AppRelease() {
    }

    public static AppRelease draft(ReleaseManifest manifest, UUID actorUserId, Instant now) {
        AppRelease release = new AppRelease();
        release.id = UUID.randomUUID();
        release.platform = manifest.platform();
        release.runtimeVersion = manifest.runtimeVersion();
        release.status = AppReleaseStatus.DRAFT;
        release.message = manifest.message();
        release.mandatory = manifest.mandatory();
        release.entryPath = manifest.entryPath();
        release.files = new ArrayList<>(manifest.files());
        release.totalBytes = manifest.totalBytes();
        release.createdAt = now;
        release.createdByUserId = actorUserId;
        return release;
    }

    public void publish(int nextLabel, Instant now) {
        if (status != AppReleaseStatus.DRAFT) {
            throw new ApiException(ErrorCode.INVALID_RELEASE_STATE, "Only a draft release can be published");
        }
        label = nextLabel;
        status = AppReleaseStatus.ACTIVE;
        publishedAt = now;
    }

    public void rollBack(Instant now) {
        if (status != AppReleaseStatus.ACTIVE) {
            throw new ApiException(ErrorCode.INVALID_RELEASE_STATE, "Only a live release can be rolled back");
        }
        status = AppReleaseStatus.ROLLED_BACK;
        rolledBackAt = now;
    }

    public UUID getId() {
        return id;
    }

    public AppPlatform getPlatform() {
        return platform;
    }

    public String getRuntimeVersion() {
        return runtimeVersion;
    }

    public Integer getLabel() {
        return label;
    }

    public AppReleaseStatus getStatus() {
        return status;
    }

    public String getMessage() {
        return message;
    }

    public boolean isMandatory() {
        return mandatory;
    }

    public String getEntryPath() {
        return entryPath;
    }

    public long getTotalBytes() {
        return totalBytes;
    }

    public List<ReleaseFile> getFiles() {
        return List.copyOf(files);
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getPublishedAt() {
        return publishedAt;
    }

    public Instant getRolledBackAt() {
        return rolledBackAt;
    }
}
