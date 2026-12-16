package com.genzpay.appupdate.api;

import com.genzpay.appupdate.service.UpdateBlobService;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/admin/app-update-blobs")
@PreAuthorize("hasRole('PLATFORM_ADMIN')")
public class AdminUpdateBlobController {

    private final UpdateBlobService blobs;

    public AdminUpdateBlobController(UpdateBlobService blobs) {
        this.blobs = blobs;
    }

    @PutMapping(path = "/{sha256}", consumes = MediaType.APPLICATION_OCTET_STREAM_VALUE)
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void upload(@PathVariable String sha256, @RequestBody byte[] bytes) {
        blobs.store(sha256, bytes);
    }
}
