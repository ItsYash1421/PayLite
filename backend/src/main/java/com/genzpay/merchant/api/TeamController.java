package com.genzpay.merchant.api;

import com.genzpay.common.security.AuthenticatedUser;
import com.genzpay.merchant.service.TeamService;
import jakarta.validation.Valid;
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
@RequestMapping("/api/v1/merchant/team")
@PreAuthorize("hasAnyRole('MERCHANT_ADMIN', 'MERCHANT_VIEWER')")
public class TeamController {

    private final TeamService teamService;

    public TeamController(TeamService teamService) {
        this.teamService = teamService;
    }

    @GetMapping
    public TeamResponse team(@AuthenticationPrincipal AuthenticatedUser user) {
        return teamService.team(user.merchantId());
    }

    @PostMapping("/invites")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('MERCHANT_ADMIN')")
    public CreatedInviteResponse invite(@AuthenticationPrincipal AuthenticatedUser user,
            @Valid @RequestBody InviteRequest request) {
        return teamService.invite(user, request.email());
    }

    @PostMapping("/invites/{inviteId}/revoke")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasRole('MERCHANT_ADMIN')")
    public void revoke(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID inviteId) {
        teamService.revoke(user, inviteId);
    }
}
