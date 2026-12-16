package com.genzpay.auth.api;

import com.genzpay.auth.service.AuthService;
import com.genzpay.common.security.AuthenticatedUser;
import com.genzpay.merchant.api.InvitePreviewResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/signup")
    @ResponseStatus(HttpStatus.CREATED)
    public AuthResponse signup(@Valid @RequestBody SignupRequest request) {
        return authService.signup(request);
    }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest request) {
        return authService.login(request);
    }

    @GetMapping("/invites/{token}")
    public InvitePreviewResponse invite(@PathVariable String token) {
        return authService.previewInvite(token);
    }

    @PostMapping("/invites/{token}/accept")
    @ResponseStatus(HttpStatus.CREATED)
    public AuthResponse acceptInvite(@PathVariable String token, @Valid @RequestBody AcceptInviteRequest request) {
        return authService.acceptInvite(token, request);
    }

    @GetMapping("/me")
    public UserResponse me(@AuthenticationPrincipal AuthenticatedUser user) {
        return authService.profile(user.userId());
    }
}
