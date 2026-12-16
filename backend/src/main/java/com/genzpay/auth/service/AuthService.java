package com.genzpay.auth.service;

import com.genzpay.account.service.AccountService;
import com.genzpay.auth.api.AcceptInviteRequest;
import com.genzpay.auth.api.AuthResponse;
import com.genzpay.auth.api.LoginRequest;
import com.genzpay.auth.api.SignupRequest;
import com.genzpay.auth.api.SignupType;
import com.genzpay.auth.api.UserResponse;
import com.genzpay.auth.domain.User;
import com.genzpay.auth.repository.UserRepository;
import com.genzpay.common.error.ApiException;
import com.genzpay.common.error.ErrorCode;
import com.genzpay.common.security.IssuedToken;
import com.genzpay.common.security.JwtService;
import com.genzpay.merchant.api.InvitePreviewResponse;
import com.genzpay.merchant.domain.Merchant;
import com.genzpay.merchant.domain.MerchantEventType;
import com.genzpay.merchant.domain.TeamInvite;
import com.genzpay.merchant.service.MerchantAuditLog;
import com.genzpay.merchant.service.MerchantService;
import com.genzpay.merchant.service.TeamService;
import java.util.Locale;
import java.util.UUID;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private static final String TOKEN_TYPE = "Bearer";

    private final UserRepository userRepository;
    private final AccountService accountService;
    private final MerchantService merchantService;
    private final MerchantAuditLog auditLog;
    private final TeamService teamService;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(UserRepository userRepository, AccountService accountService, MerchantService merchantService,
            MerchantAuditLog auditLog, TeamService teamService, PasswordEncoder passwordEncoder,
            JwtService jwtService) {
        this.userRepository = userRepository;
        this.accountService = accountService;
        this.merchantService = merchantService;
        this.auditLog = auditLog;
        this.teamService = teamService;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @Transactional
    public AuthResponse signup(SignupRequest request) {
        String email = normalise(request.email());
        if (userRepository.existsByEmail(email)) {
            throw new ApiException(ErrorCode.EMAIL_TAKEN);
        }
        String passwordHash = passwordEncoder.encode(request.password());
        String fullName = request.fullName().trim();
        User user = request.typeOrDefault() == SignupType.MERCHANT
                ? createMerchantAdmin(email, passwordHash, fullName, request.businessName())
                : createCustomer(email, passwordHash, fullName);
        return authenticated(user);
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        User user = userRepository.findByEmail(normalise(request.email()))
                .filter(candidate -> passwordEncoder.matches(request.password(), candidate.getPasswordHash()))
                .orElseThrow(() -> new ApiException(ErrorCode.INVALID_CREDENTIALS));
        return authenticated(user);
    }

    @Transactional(readOnly = true)
    public InvitePreviewResponse previewInvite(String token) {
        return teamService.preview(token);
    }

    @Transactional
    public AuthResponse acceptInvite(String token, AcceptInviteRequest request) {
        TeamInvite invite = teamService.consume(token);
        if (userRepository.existsByEmail(invite.getEmail())) {
            throw new ApiException(ErrorCode.EMAIL_TAKEN);
        }
        return authenticated(persist(User.merchantViewer(invite.getEmail(), passwordEncoder.encode(request.password()),
                request.fullName().trim(), invite.getMerchantId())));
    }

    @Transactional(readOnly = true)
    public UserResponse profile(UUID userId) {
        return userRepository.findById(userId)
                .map(UserResponse::from)
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "User not found"));
    }

    private User createCustomer(String email, String passwordHash, String fullName) {
        User user = persist(User.customer(email, passwordHash, fullName));
        accountService.openCustomerWallet(user.getId());
        return user;
    }

    private User createMerchantAdmin(String email, String passwordHash, String fullName, String businessName) {
        if (businessName == null || businessName.isBlank()) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "businessName is required for merchant signups");
        }
        Merchant merchant = merchantService.register(businessName.trim());
        User user = persist(User.merchantAdmin(email, passwordHash, fullName, merchant.getId()));
        auditLog.record(merchant.getId(), MerchantEventType.SIGNED_UP, user.getId(), null);
        return user;
    }

    private User persist(User user) {
        try {
            return userRepository.saveAndFlush(user);
        } catch (DataIntegrityViolationException ex) {
            throw new ApiException(ErrorCode.EMAIL_TAKEN);
        }
    }

    private AuthResponse authenticated(User user) {
        IssuedToken token = jwtService.issue(user.toPrincipal());
        return new AuthResponse(token.value(), TOKEN_TYPE, token.expiresAt(), UserResponse.from(user));
    }

    private static String normalise(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }
}
