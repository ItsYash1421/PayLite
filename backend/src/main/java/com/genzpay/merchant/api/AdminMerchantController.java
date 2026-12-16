package com.genzpay.merchant.api;

import com.genzpay.common.pagination.PageRequests;
import com.genzpay.common.pagination.PageResponse;
import com.genzpay.common.security.AuthenticatedUser;
import com.genzpay.merchant.domain.MerchantStatus;
import com.genzpay.merchant.service.AdminMerchantService;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/admin/merchants")
@PreAuthorize("hasRole('PLATFORM_ADMIN')")
public class AdminMerchantController {

    private final AdminMerchantService adminMerchantService;

    public AdminMerchantController(AdminMerchantService adminMerchantService) {
        this.adminMerchantService = adminMerchantService;
    }

    @GetMapping
    public PageResponse<AdminMerchantSummaryResponse> list(@RequestParam(required = false) MerchantStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "" + PageRequests.DEFAULT_SIZE) int size) {
        return adminMerchantService.list(status, PageRequests.newestFirst(page, size));
    }

    @GetMapping("/{merchantId}")
    public AdminMerchantDetailResponse get(@PathVariable UUID merchantId) {
        return adminMerchantService.detail(merchantId);
    }

    @PostMapping("/{merchantId}/approve")
    public AdminMerchantDetailResponse approve(@AuthenticationPrincipal AuthenticatedUser admin,
            @PathVariable UUID merchantId) {
        return adminMerchantService.approve(merchantId, admin);
    }

    @PostMapping("/{merchantId}/reject")
    public AdminMerchantDetailResponse reject(@AuthenticationPrincipal AuthenticatedUser admin,
            @PathVariable UUID merchantId, @Valid @RequestBody ReasonRequest request) {
        return adminMerchantService.reject(merchantId, admin, request.reason());
    }

    @PostMapping("/{merchantId}/suspend")
    public AdminMerchantDetailResponse suspend(@AuthenticationPrincipal AuthenticatedUser admin,
            @PathVariable UUID merchantId, @Valid @RequestBody ReasonRequest request) {
        return adminMerchantService.suspend(merchantId, admin, request.reason());
    }

    @PostMapping("/{merchantId}/reinstate")
    public AdminMerchantDetailResponse reinstate(@AuthenticationPrincipal AuthenticatedUser admin,
            @PathVariable UUID merchantId) {
        return adminMerchantService.reinstate(merchantId, admin);
    }
}
