package com.genzpay.appupdate.api;

import com.genzpay.appupdate.domain.AppPlatform;
import com.genzpay.appupdate.domain.AppRelease;
import com.genzpay.appupdate.domain.AppReleaseStatus;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record AppReleaseResponse(UUID id, AppPlatform platform, String runtimeVersion, Integer label,
        AppReleaseStatus status, String message, boolean mandatory, String entryPath, int fileCount,
        long totalBytes, List<String> missingFiles, Instant createdAt, Instant publishedAt, Instant rolledBackAt) {

    public static AppReleaseResponse from(AppRelease release, List<String> missingFiles) {
        return new AppReleaseResponse(release.getId(), release.getPlatform(), release.getRuntimeVersion(),
                release.getLabel(), release.getStatus(), release.getMessage(), release.isMandatory(),
                release.getEntryPath(), release.getFiles().size(), release.getTotalBytes(), missingFiles,
                release.getCreatedAt(), release.getPublishedAt(), release.getRolledBackAt());
    }
}
