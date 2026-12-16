package com.genzpay.appconfig.api;

import com.genzpay.appconfig.domain.FeatureFlagKey;
import com.genzpay.appconfig.service.FeatureFlagService;
import com.genzpay.common.security.AuthenticatedUser;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/admin/flags")
@PreAuthorize("hasRole('PLATFORM_ADMIN')")
public class AdminFeatureFlagController {

    private final FeatureFlagService flags;

    public AdminFeatureFlagController(FeatureFlagService flags) {
        this.flags = flags;
    }

    @GetMapping
    public List<FeatureFlagResponse> list() {
        return flags.list();
    }

    @PutMapping("/{key}")
    public FeatureFlagResponse set(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable FeatureFlagKey key,
            @Valid @RequestBody SetFeatureFlagRequest request) {
        return flags.set(key, request.enabled(), user.userId());
    }
}
