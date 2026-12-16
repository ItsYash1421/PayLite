package com.genzpay.appconfig.api;

import com.genzpay.appconfig.domain.BannerImage;
import com.genzpay.appconfig.service.BannerImageService;
import java.time.Duration;
import java.util.UUID;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.context.request.WebRequest;

@RestController
@RequestMapping("/api/v1/banner-images")
public class BannerImageController {

    private static final Duration CACHE_FOR = Duration.ofDays(365);

    private final BannerImageService images;

    public BannerImageController(BannerImageService images) {
        this.images = images;
    }

    @GetMapping("/{imageId}")
    public ResponseEntity<byte[]> content(@PathVariable UUID imageId, WebRequest request) {
        BannerImage image = images.content(imageId);
        String etag = "\"" + image.getSha256() + "\"";
        CacheControl cache = CacheControl.maxAge(CACHE_FOR).cachePublic().immutable();
        if (request.checkNotModified(etag)) {
            return ResponseEntity.status(304).eTag(etag).cacheControl(cache).build();
        }
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(image.getContentType()))
                .contentLength(image.getSizeBytes())
                .eTag(etag)
                .cacheControl(cache)
                .body(image.getBytes());
    }
}
