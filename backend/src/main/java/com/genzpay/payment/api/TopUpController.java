package com.genzpay.payment.api;

import com.genzpay.common.security.AuthenticatedUser;
import com.genzpay.payment.service.TopUpService;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/wallet/top-ups")
@PreAuthorize("hasRole('CUSTOMER')")
public class TopUpController {

    private final TopUpService topUpService;

    public TopUpController(TopUpService topUpService) {
        this.topUpService = topUpService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public TopUpResponse create(@AuthenticationPrincipal AuthenticatedUser user,
            @Valid @RequestBody TopUpRequest request) {
        return topUpService.create(user.userId(), request);
    }

    @PostMapping("/{paymentId}/confirm")
    public PaymentResponse confirm(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID paymentId,
            @Valid @RequestBody ConfirmTopUpRequest request) {
        return topUpService.confirm(user.userId(), paymentId, request);
    }
}
