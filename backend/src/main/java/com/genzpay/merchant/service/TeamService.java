package com.genzpay.merchant.service;

import com.genzpay.auth.repository.UserRepository;
import com.genzpay.common.error.ApiException;
import com.genzpay.common.error.ErrorCode;
import com.genzpay.common.security.AuthenticatedUser;
import com.genzpay.merchant.api.CreatedInviteResponse;
import com.genzpay.merchant.api.InvitePreviewResponse;
import com.genzpay.merchant.api.TeamInviteResponse;
import com.genzpay.merchant.api.TeamMemberResponse;
import com.genzpay.merchant.api.TeamResponse;
import com.genzpay.merchant.domain.InviteStatus;
import com.genzpay.merchant.domain.TeamInvite;
import com.genzpay.merchant.repository.TeamInviteRepository;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@Service
public class TeamService {

    public static final Duration INVITE_TTL = Duration.ofDays(7);
    private static final String INVALID_INVITE = "This invite link is invalid or has expired";

    private final TeamInviteRepository inviteRepository;
    private final UserRepository userRepository;
    private final MerchantService merchantService;
    private final InviteTokens tokens;
    private final Clock clock;

    public TeamService(TeamInviteRepository inviteRepository, UserRepository userRepository,
            MerchantService merchantService, InviteTokens tokens, Clock clock) {
        this.inviteRepository = inviteRepository;
        this.userRepository = userRepository;
        this.merchantService = merchantService;
        this.tokens = tokens;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public TeamResponse team(UUID merchantId) {
        Instant now = clock.instant();
        return new TeamResponse(
                userRepository.findByMerchantIdOrderByCreatedAtAsc(merchantId).stream()
                        .map(TeamMemberResponse::from)
                        .toList(),
                inviteRepository.findByMerchantIdOrderByCreatedAtDesc(merchantId).stream()
                        .filter(invite -> invite.statusAt(now) == InviteStatus.PENDING)
                        .map(invite -> TeamInviteResponse.from(invite, now))
                        .toList());
    }

    @Transactional
    public CreatedInviteResponse invite(AuthenticatedUser admin, String email) {
        if (userRepository.existsByEmail(email)) {
            throw new ApiException(ErrorCode.EMAIL_TAKEN);
        }
        Instant now = clock.instant();
        inviteRepository.findByMerchantIdAndEmail(admin.merchantId(), email).stream()
                .filter(existing -> existing.statusAt(now) == InviteStatus.PENDING)
                .forEach(existing -> existing.revoke(now));
        String token = tokens.newToken();
        TeamInvite invite = inviteRepository.saveAndFlush(new TeamInvite(admin.merchantId(), email,
                tokens.hash(token), admin.userId(), now.plus(INVITE_TTL)));
        return new CreatedInviteResponse(TeamInviteResponse.from(invite, now), token);
    }

    @Transactional
    public void revoke(AuthenticatedUser admin, UUID inviteId) {
        TeamInvite invite = inviteRepository.findByIdForUpdate(inviteId)
                .filter(candidate -> candidate.getMerchantId().equals(admin.merchantId()))
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "Invite not found"));
        invite.revoke(clock.instant());
    }

    @Transactional(readOnly = true)
    public InvitePreviewResponse preview(String token) {
        TeamInvite invite = inviteRepository.findByTokenHash(tokens.hash(token))
                .filter(candidate -> candidate.statusAt(clock.instant()) == InviteStatus.PENDING)
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, INVALID_INVITE));
        return new InvitePreviewResponse(invite.getEmail(), merchantService.require(invite.getMerchantId()).getName(),
                invite.getRole(), invite.getExpiresAt());
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public TeamInvite consume(String token) {
        TeamInvite invite = inviteRepository.findByTokenHashForUpdate(tokens.hash(token))
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, INVALID_INVITE));
        invite.accept(clock.instant());
        return invite;
    }
}
