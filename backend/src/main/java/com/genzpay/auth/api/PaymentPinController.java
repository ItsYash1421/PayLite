package com.genzpay.auth.api;

import com.genzpay.auth.service.PaymentPinService;
import com.genzpay.common.security.AuthenticatedUser;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/wallet/pin")
@PreAuthorize("hasRole('CUSTOMER')")
public class PaymentPinController {

    private final PaymentPinService pinService;

    public PaymentPinController(PaymentPinService pinService) {
        this.pinService = pinService;
    }

    @GetMapping
    public PinStatusResponse status(@AuthenticationPrincipal AuthenticatedUser user) {
        return pinService.status(user.userId());
    }

    @PostMapping
    public PinStatusResponse set(@AuthenticationPrincipal AuthenticatedUser user,
            @Valid @RequestBody SetPinRequest request) {
        return pinService.set(user.userId(), request);
    }
}
