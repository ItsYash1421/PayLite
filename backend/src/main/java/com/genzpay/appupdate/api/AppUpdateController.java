package com.genzpay.appupdate.api;

import com.genzpay.appupdate.domain.AppPlatform;
import com.genzpay.appupdate.domain.UpdateBlob;
import com.genzpay.appupdate.service.AppReleaseService;
import com.genzpay.appupdate.service.UpdateBlobService;
import java.time.Duration;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.context.request.WebRequest;

@RestController
@RequestMapping("/api/v1/app-updates")
public class AppUpdateController {

    private static final Duration CACHE_FOR = Duration.ofDays(365);

    private final AppReleaseService releases;
    private final UpdateBlobService blobs;

    public AppUpdateController(AppReleaseService releases, UpdateBlobService blobs) {
        this.releases = releases;
        this.blobs = blobs;
    }

    @GetMapping("/latest")
    public ResponseEntity<LatestUpdateResponse> latest(@RequestParam AppPlatform platform,
            @RequestParam String runtimeVersion, @RequestParam(required = false) Integer currentLabel) {
        return releases.latest(platform, runtimeVersion, currentLabel)
                .map(update -> ResponseEntity.ok().cacheControl(CacheControl.noCache()).body(update))
                .orElseGet(() -> ResponseEntity.noContent().cacheControl(CacheControl.noCache()).build());
    }

    @GetMapping("/blobs/{sha256}")
    public ResponseEntity<byte[]> blob(@PathVariable String sha256, WebRequest request) {
        String etag = "\"" + sha256 + "\"";
        CacheControl cache = CacheControl.maxAge(CACHE_FOR).cachePublic().immutable();
        if (request.checkNotModified(etag)) {
            return ResponseEntity.status(304).eTag(etag).cacheControl(cache).build();
        }
        UpdateBlob blob = blobs.content(sha256);
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_OCTET_STREAM)
                .contentLength(blob.getSizeBytes())
                .eTag(etag)
                .cacheControl(cache)
                .body(blob.getBytes());
    }
}
