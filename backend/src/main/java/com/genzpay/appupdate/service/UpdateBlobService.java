package com.genzpay.appupdate.service;

import com.genzpay.appupdate.domain.UpdateBlob;
import com.genzpay.appupdate.repository.UpdateBlobRepository;
import com.genzpay.common.error.ApiException;
import com.genzpay.common.error.ErrorCode;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Clock;
import java.time.Instant;
import java.util.Collection;
import java.util.HexFormat;
import java.util.Set;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UpdateBlobService {

    public static final int MAX_BLOB_BYTES = 16 * 1024 * 1024;

    private final UpdateBlobRepository repository;
    private final Clock clock;

    public UpdateBlobService(UpdateBlobRepository repository, Clock clock) {
        this.repository = repository;
        this.clock = clock;
    }

    @Transactional
    public void store(String sha256, byte[] bytes) {
        ReleaseRules.requireSha256(sha256);
        if (bytes == null || bytes.length == 0 || bytes.length > MAX_BLOB_BYTES) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "A file must be between 1 byte and 16 MB");
        }
        if (!sha256.equals(sha256Of(bytes))) {
            throw new ApiException(ErrorCode.BLOB_HASH_MISMATCH);
        }
        if (!repository.existsById(sha256)) {
            repository.saveAndFlush(UpdateBlob.of(sha256, bytes, Instant.now(clock)));
        }
    }

    @Transactional(readOnly = true)
    public UpdateBlob content(String sha256) {
        ReleaseRules.requireSha256(sha256);
        return repository.findById(sha256)
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "File not found"));
    }

    @Transactional(readOnly = true)
    public Set<String> storedAmong(Collection<String> hashes) {
        return hashes.isEmpty() ? Set.of() : repository.storedAmong(hashes);
    }

    static String sha256Of(byte[] bytes) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(bytes));
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 is not available", ex);
        }
    }
}
