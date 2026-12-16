package com.genzpay.appupdate.api;

import com.genzpay.appupdate.domain.AppPlatform;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

public record CreateAppReleaseRequest(
        @NotNull AppPlatform platform,
        @NotBlank @Size(max = 20) String runtimeVersion,
        @NotBlank @Size(max = 200) String message,
        boolean mandatory,
        @NotBlank @Size(max = 300) String entryPath,
        @NotNull @Size(min = 1, max = 500) List<@Valid @NotNull ReleaseFileRequest> files) {
}
