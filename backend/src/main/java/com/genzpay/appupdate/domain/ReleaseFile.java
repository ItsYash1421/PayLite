package com.genzpay.appupdate.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

@Embeddable
public class ReleaseFile {

    @Column(nullable = false, length = 300)
    private String path;

    @Column(nullable = false, length = 64)
    private String sha256;

    @Column(name = "size_bytes", nullable = false)
    private int sizeBytes;

    protected ReleaseFile() {
    }

    public ReleaseFile(String path, String sha256, int sizeBytes) {
        this.path = path;
        this.sha256 = sha256;
        this.sizeBytes = sizeBytes;
    }

    public String getPath() {
        return path;
    }

    public String getSha256() {
        return sha256;
    }

    public int getSizeBytes() {
        return sizeBytes;
    }
}
