package com.genzpay.appupdate.domain;

import java.util.List;

public record ReleaseManifest(AppPlatform platform, String runtimeVersion, String message, boolean mandatory,
        String entryPath, List<ReleaseFile> files) {

    public long totalBytes() {
        return files.stream().mapToLong(ReleaseFile::getSizeBytes).sum();
    }
}
