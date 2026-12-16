package com.genzpay.appupdate.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "app_update_blobs")
public class UpdateBlob {

    @Id
    @Column(length = 64)
    private String sha256;

    @Column(name = "size_bytes", nullable = false)
    private int sizeBytes;

    @Column(nullable = false, columnDefinition = "bytea")
    private byte[] bytes;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected UpdateBlob() {
    }

    public static UpdateBlob of(String sha256, byte[] bytes, Instant now) {
        UpdateBlob blob = new UpdateBlob();
        blob.sha256 = sha256;
        blob.sizeBytes = bytes.length;
        blob.bytes = bytes;
        blob.createdAt = now;
        return blob;
    }

    public String getSha256() {
        return sha256;
    }

    public int getSizeBytes() {
        return sizeBytes;
    }

    public byte[] getBytes() {
        return bytes;
    }
}
