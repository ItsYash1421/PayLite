package com.genzpay.appupdate.api;

import com.genzpay.appupdate.service.AppReleaseService;
import com.genzpay.common.security.AuthenticatedUser;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/admin/app-releases")
@PreAuthorize("hasRole('PLATFORM_ADMIN')")
public class AdminAppReleaseController {

    private final AppReleaseService releases;

    public AdminAppReleaseController(AppReleaseService releases) {
        this.releases = releases;
    }

    @GetMapping
    public List<AppReleaseResponse> list() {
        return releases.list();
    }

    @GetMapping("/{releaseId}")
    public AppReleaseResponse get(@PathVariable UUID releaseId) {
        return releases.get(releaseId);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public AppReleaseResponse create(@AuthenticationPrincipal AuthenticatedUser user,
            @Valid @RequestBody CreateAppReleaseRequest request) {
        return releases.createDraft(request, user.userId());
    }

    @PostMapping("/{releaseId}/publish")
    public AppReleaseResponse publish(@PathVariable UUID releaseId) {
        return releases.publish(releaseId);
    }

    @PostMapping("/{releaseId}/rollback")
    public AppReleaseResponse rollBack(@PathVariable UUID releaseId) {
        return releases.rollBack(releaseId);
    }
}
