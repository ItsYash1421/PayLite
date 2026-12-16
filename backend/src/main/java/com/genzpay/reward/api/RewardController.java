package com.genzpay.reward.api;

import com.genzpay.common.pagination.PageRequests;
import com.genzpay.common.pagination.PageResponse;
import com.genzpay.common.security.AuthenticatedUser;
import com.genzpay.reward.service.RewardService;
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
@RequestMapping("/api/v1/rewards")
@PreAuthorize("hasRole('CUSTOMER')")
public class RewardController {

    private final RewardService rewards;

    public RewardController(RewardService rewards) {
        this.rewards = rewards;
    }

    @GetMapping
    public RewardSummaryResponse summary(@AuthenticationPrincipal AuthenticatedUser user) {
        return rewards.summary(user.userId());
    }

    @GetMapping("/cards")
    public PageResponse<RewardCardResponse> cards(@AuthenticationPrincipal AuthenticatedUser user,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "" + PageRequests.DEFAULT_SIZE) int size) {
        return rewards.cards(user.userId(), page, size);
    }

    @PostMapping("/cards/{cardId}/reveal")
    public RewardCardResponse reveal(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID cardId) {
        return rewards.reveal(user.userId(), cardId);
    }

    @PostMapping("/redeem")
    public RedeemCoinsResponse redeem(@AuthenticationPrincipal AuthenticatedUser user,
            @Valid @RequestBody RedeemCoinsRequest request) {
        return rewards.redeem(user.userId(), request.coins());
    }
}
