package com.genzpay.appupdate.api;

import com.genzpay.appupdate.domain.ReleaseFile;

public record UpdateFileResponse(String path, String sha256, int sizeBytes, String url) {

    public static String urlOf(String sha256) {
        return "/api/v1/app-updates/blobs/" + sha256;
    }

    public static UpdateFileResponse from(ReleaseFile file) {
        return new UpdateFileResponse(file.getPath(), file.getSha256(), file.getSizeBytes(), urlOf(file.getSha256()));
    }
}
