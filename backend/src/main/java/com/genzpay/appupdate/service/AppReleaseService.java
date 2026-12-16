package com.genzpay.appupdate.service;

import com.genzpay.appupdate.api.AppReleaseResponse;
import com.genzpay.appupdate.api.CreateAppReleaseRequest;
import com.genzpay.appupdate.api.LatestUpdateResponse;
import com.genzpay.appupdate.domain.AppPlatform;
import com.genzpay.appupdate.domain.AppRelease;
import com.genzpay.appupdate.domain.AppReleaseStatus;
import com.genzpay.appupdate.domain.ReleaseFile;
import com.genzpay.appupdate.repository.AppReleaseRepository;
import com.genzpay.common.error.ApiException;
import com.genzpay.common.error.ErrorCode;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AppReleaseService {

    private final AppReleaseRepository releases;
    private final UpdateBlobService blobs;
    private final Clock clock;

    public AppReleaseService(AppReleaseRepository releases, UpdateBlobService blobs, Clock clock) {
        this.releases = releases;
        this.blobs = blobs;
        this.clock = clock;
    }

    @Transactional
    public AppReleaseResponse createDraft(CreateAppReleaseRequest request, UUID actorUserId) {
        AppRelease release = releases.saveAndFlush(
                AppRelease.draft(ReleaseRules.manifestOf(request), actorUserId, Instant.now(clock)));
        return describe(release);
    }

    @Transactional
    public AppReleaseResponse publish(UUID releaseId) {
        AppRelease release = find(releaseId);
        if (!missingHashes(release).isEmpty()) {
            throw new ApiException(ErrorCode.RELEASE_FILES_MISSING);
        }
        releases.lockReleaseLine(release.getPlatform() + "/" + release.getRuntimeVersion());
        int next = releases.highestLabel(release.getPlatform(), release.getRuntimeVersion()) + 1;
        release.publish(next, Instant.now(clock));
        return describe(releases.saveAndFlush(release));
    }

    @Transactional
    public AppReleaseResponse rollBack(UUID releaseId) {
        AppRelease release = find(releaseId);
        release.rollBack(Instant.now(clock));
        return describe(releases.saveAndFlush(release));
    }

    @Transactional(readOnly = true)
    public AppReleaseResponse get(UUID releaseId) {
        return describe(find(releaseId));
    }

    @Transactional(readOnly = true)
    public List<AppReleaseResponse> list() {
        return releases.findTop50ByOrderByCreatedAtDesc().stream().map(this::describe).toList();
    }

    @Transactional(readOnly = true)
    public Optional<LatestUpdateResponse> latest(AppPlatform platform, String runtimeVersion, Integer currentLabel) {
        return releases.findFirstByPlatformAndRuntimeVersionAndStatusOrderByLabelDesc(platform, runtimeVersion,
                        AppReleaseStatus.ACTIVE)
                .map(release -> LatestUpdateResponse.from(release,
                        mandatorySince(platform, runtimeVersion, currentLabel, release)));
    }

    private boolean mandatorySince(AppPlatform platform, String runtimeVersion, Integer currentLabel,
            AppRelease latest) {
        if (latest.isMandatory()) {
            return true;
        }
        int since = currentLabel == null ? 0 : currentLabel;
        return since < latest.getLabel() && releases
                .existsByPlatformAndRuntimeVersionAndStatusAndMandatoryTrueAndLabelGreaterThan(platform,
                        runtimeVersion, AppReleaseStatus.ACTIVE, since);
    }

    private AppRelease find(UUID releaseId) {
        return releases.findById(releaseId)
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "Release not found"));
    }

    private AppReleaseResponse describe(AppRelease release) {
        List<String> missing = release.getStatus() == AppReleaseStatus.DRAFT ? missingHashes(release) : List.of();
        return AppReleaseResponse.from(release, missing);
    }

    private List<String> missingHashes(AppRelease release) {
        List<String> hashes = release.getFiles().stream().map(ReleaseFile::getSha256).distinct().toList();
        Set<String> stored = blobs.storedAmong(hashes);
        return hashes.stream().filter(hash -> !stored.contains(hash)).toList();
    }
}
