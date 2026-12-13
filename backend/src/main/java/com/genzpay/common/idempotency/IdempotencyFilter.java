package com.genzpay.common.idempotency;

import com.genzpay.common.error.ApiException;
import com.genzpay.common.error.ErrorCode;
import com.genzpay.common.error.ErrorResponseWriter;
import com.genzpay.common.security.AuthenticatedUser;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.Optional;
import java.util.Set;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import org.springframework.web.util.ContentCachingResponseWrapper;

@Component
public class IdempotencyFilter extends OncePerRequestFilter {

    public static final String KEY_HEADER = "Idempotency-Key";
    public static final String REPLAYED_HEADER = "Idempotent-Replayed";
    private static final int MAX_KEY_LENGTH = 255;
    private static final String API_PREFIX = "/api/";
    private static final String ANONYMOUS_OWNER = "anonymous";
    private static final Set<String> WRITE_METHODS = Set.of("POST", "PUT", "PATCH", "DELETE");

    private final IdempotencyService idempotencyService;
    private final IdempotencyProperties properties;
    private final ErrorResponseWriter errorWriter;

    public IdempotencyFilter(IdempotencyService idempotencyService, IdempotencyProperties properties,
            ErrorResponseWriter errorWriter) {
        this.idempotencyService = idempotencyService;
        this.properties = properties;
        this.errorWriter = errorWriter;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = request.getRequestURI();
        return !path.startsWith(API_PREFIX)
                || !WRITE_METHODS.contains(request.getMethod())
                || properties.exemptPaths().contains(path);
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String key = request.getHeader(KEY_HEADER);
        if (key == null || key.isBlank()) {
            errorWriter.write(request, response, ErrorCode.IDEMPOTENCY_KEY_REQUIRED);
            return;
        }
        if (key.length() > MAX_KEY_LENGTH) {
            errorWriter.write(request, response, ErrorCode.IDEMPOTENCY_KEY_INVALID);
            return;
        }
        CachedBodyRequest cachedRequest = new CachedBodyRequest(request);
        String owner = currentOwner();
        Optional<StoredResponse> stored;
        try {
            stored = idempotencyService.begin(owner, key, fingerprint(cachedRequest));
        } catch (ApiException ex) {
            errorWriter.write(request, response, ex.code(), ex.getMessage());
            return;
        }
        if (stored.isPresent()) {
            replay(stored.get(), response);
            return;
        }
        execute(cachedRequest, response, chain, owner, key);
    }

    private void execute(CachedBodyRequest request, HttpServletResponse response, FilterChain chain, String owner,
            String key) throws ServletException, IOException {
        ContentCachingResponseWrapper cachingResponse = new ContentCachingResponseWrapper(response);
        boolean recorded = false;
        try {
            chain.doFilter(request, cachingResponse);
            if (cachingResponse.getStatus() < HttpServletResponse.SC_INTERNAL_SERVER_ERROR) {
                idempotencyService.complete(owner, key, new StoredResponse(cachingResponse.getStatus(),
                        cachingResponse.getContentType(), cachingResponse.getContentAsByteArray()));
                recorded = true;
            }
        } finally {
            if (!recorded) {
                idempotencyService.release(owner, key);
            }
            cachingResponse.copyBodyToResponse();
        }
    }

    private static void replay(StoredResponse stored, HttpServletResponse response) throws IOException {
        response.setStatus(stored.status());
        if (stored.contentType() != null) {
            response.setContentType(stored.contentType());
        }
        response.setHeader(REPLAYED_HEADER, "true");
        if (stored.body() != null) {
            response.getOutputStream().write(stored.body());
        }
    }

    private static String currentOwner() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.getPrincipal() instanceof AuthenticatedUser user) {
            return user.userId().toString();
        }
        return ANONYMOUS_OWNER;
    }

    private static String fingerprint(CachedBodyRequest request) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            digest.update(request.getMethod().getBytes(StandardCharsets.UTF_8));
            digest.update((byte) ' ');
            digest.update(request.getRequestURI().getBytes(StandardCharsets.UTF_8));
            if (request.getQueryString() != null) {
                digest.update((byte) '?');
                digest.update(request.getQueryString().getBytes(StandardCharsets.UTF_8));
            }
            digest.update((byte) '\n');
            digest.update(request.body());
            return HexFormat.of().formatHex(digest.digest());
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 is not available", ex);
        }
    }
}
