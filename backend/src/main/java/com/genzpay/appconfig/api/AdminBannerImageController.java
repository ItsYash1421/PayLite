package com.genzpay.appconfig.api;

import com.genzpay.appconfig.service.BannerImageService;
import com.genzpay.common.security.AuthenticatedUser;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/admin/banner-images")
@PreAuthorize("hasRole('PLATFORM_ADMIN')")
public class AdminBannerImageController {

    private final BannerImageService images;

    public AdminBannerImageController(BannerImageService images) {
        this.images = images;
    }

    @GetMapping
    public List<BannerImageResponse> list() {
        return images.list();
    }

    @PostMapping(consumes = {MediaType.IMAGE_PNG_VALUE, MediaType.IMAGE_JPEG_VALUE})
    @ResponseStatus(HttpStatus.CREATED)
    public BannerImageResponse upload(@AuthenticationPrincipal AuthenticatedUser user, @RequestParam String name,
            @RequestBody byte[] bytes) {
        return images.upload(name, bytes, user.userId());
    }
}
