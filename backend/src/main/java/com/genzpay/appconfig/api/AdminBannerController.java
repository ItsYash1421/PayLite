package com.genzpay.appconfig.api;

import com.genzpay.appconfig.service.BannerService;
import com.genzpay.common.security.AuthenticatedUser;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/admin/banners")
@PreAuthorize("hasRole('PLATFORM_ADMIN')")
public class AdminBannerController {

    private final BannerService banners;

    public AdminBannerController(BannerService banners) {
        this.banners = banners;
    }

    @GetMapping
    public List<BannerResponse> list() {
        return banners.list();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public BannerResponse create(@AuthenticationPrincipal AuthenticatedUser user,
            @Valid @RequestBody BannerRequest request) {
        return banners.create(request, user.userId());
    }

    @PutMapping("/{bannerId}")
    public BannerResponse update(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID bannerId,
            @Valid @RequestBody BannerRequest request) {
        return banners.update(bannerId, request, user.userId());
    }

    @DeleteMapping("/{bannerId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable UUID bannerId) {
        banners.delete(bannerId);
    }
}
