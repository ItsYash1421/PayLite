package com.genzpay.appupdate.api;

import jakarta.validation.constraints.NotBlank;

public record ReleaseFileRequest(@NotBlank String path, @NotBlank String sha256, int sizeBytes) {
}
