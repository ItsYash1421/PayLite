package com.genzpay.appconfig.api;

import com.genzpay.appconfig.domain.BannerPlacement;
import com.genzpay.appconfig.service.BannerSlotService;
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
@RequestMapping("/api/v1/admin/banner-slots")
@PreAuthorize("hasRole('PLATFORM_ADMIN')")
public class AdminBannerSlotController {

    private final BannerSlotService slots;

    public AdminBannerSlotController(BannerSlotService slots) {
        this.slots = slots;
    }

    @GetMapping
    public List<BannerSlotResponse> list() {
        return slots.list();
    }

    @PutMapping("/{placement}")
    public BannerSlotResponse change(@AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable BannerPlacement placement, @Valid @RequestBody BannerSlotRequest request) {
        return slots.change(placement, request, user.userId());
    }
}
