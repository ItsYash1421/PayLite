package com.genzpay.appupdate.api;

import com.genzpay.appupdate.domain.AppRelease;
import java.util.List;
import java.util.UUID;

public record LatestUpdateResponse(UUID releaseId, int label, String runtimeVersion, String message,
        boolean mandatory, String entryPath, long totalBytes, List<UpdateFileResponse> files) {

    public static LatestUpdateResponse from(AppRelease release, boolean mandatory) {
        return new LatestUpdateResponse(release.getId(), release.getLabel(), release.getRuntimeVersion(),
                release.getMessage(), mandatory, release.getEntryPath(), release.getTotalBytes(),
                release.getFiles().stream().map(UpdateFileResponse::from).toList());
    }
}
