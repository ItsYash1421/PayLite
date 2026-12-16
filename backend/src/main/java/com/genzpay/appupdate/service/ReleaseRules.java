package com.genzpay.appupdate.service;

import com.genzpay.appupdate.api.CreateAppReleaseRequest;
import com.genzpay.appupdate.api.ReleaseFileRequest;
import com.genzpay.appupdate.domain.ReleaseFile;
import com.genzpay.appupdate.domain.ReleaseManifest;
import com.genzpay.common.error.ApiException;
import com.genzpay.common.error.ErrorCode;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.regex.Pattern;

final class ReleaseRules {

    static final int MAX_FILES = 500;
    static final long MAX_RELEASE_BYTES = 64L * 1024 * 1024;

    private static final Pattern SHA256 = Pattern.compile("[0-9a-f]{64}");
    private static final Pattern RUNTIME_VERSION = Pattern.compile("[0-9A-Za-z.+-]{1,20}");
    private static final Pattern PATH = Pattern.compile("[A-Za-z0-9@_.+-]+(/[A-Za-z0-9@_.+-]+)*");

    private ReleaseRules() {
    }

    static void requireSha256(String sha256) {
        if (sha256 == null || !SHA256.matcher(sha256).matches()) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "Use a lowercase hex sha256");
        }
    }

    static ReleaseManifest manifestOf(CreateAppReleaseRequest request) {
        String runtimeVersion = request.runtimeVersion().trim();
        if (!RUNTIME_VERSION.matcher(runtimeVersion).matches()) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "Runtime version must be up to 20 letters, digits or .+-");
        }
        String message = request.message().trim();
        if (message.isEmpty()) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "Describe what this release changes");
        }
        List<ReleaseFileRequest> requested = request.files();
        if (requested.isEmpty() || requested.size() > MAX_FILES) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "A release holds between 1 and 500 files");
        }
        Set<String> paths = new HashSet<>();
        List<ReleaseFile> files = requested.stream().map(file -> fileOf(file, paths)).toList();
        if (!paths.contains(request.entryPath())) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "The entry bundle must be one of the files");
        }
        ReleaseManifest manifest = new ReleaseManifest(request.platform(), runtimeVersion, message,
                request.mandatory(), request.entryPath(), files);
        if (manifest.totalBytes() > MAX_RELEASE_BYTES) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "A release can be at most 64 MB");
        }
        return manifest;
    }

    private static ReleaseFile fileOf(ReleaseFileRequest file, Set<String> paths) {
        String path = file.path();
        if (path.length() > 300 || !PATH.matcher(path).matches() || path.contains("..")) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "File paths must be relative, without .. segments");
        }
        if (!paths.add(path)) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "Each file path may appear once");
        }
        requireSha256(file.sha256());
        if (file.sizeBytes() <= 0 || file.sizeBytes() > UpdateBlobService.MAX_BLOB_BYTES) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "A file must be between 1 byte and 16 MB");
        }
        return new ReleaseFile(path, file.sha256(), file.sizeBytes());
    }
}
