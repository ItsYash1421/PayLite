package com.genzpay.appconfig.service;

import com.genzpay.appconfig.api.BannerImageResponse;
import com.genzpay.appconfig.domain.BannerImage;
import com.genzpay.appconfig.domain.ImageFacts;
import com.genzpay.appconfig.repository.BannerImageRepository;
import com.genzpay.common.error.ApiException;
import com.genzpay.common.error.ErrorCode;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class BannerImageService {

    private static final int MAX_NAME_LENGTH = 80;

    private final BannerImageRepository repository;
    private final Clock clock;

    public BannerImageService(BannerImageRepository repository, Clock clock) {
        this.repository = repository;
        this.clock = clock;
    }

    @Transactional
    public BannerImageResponse upload(String name, byte[] bytes, UUID actorUserId) {
        String cleanName = name == null ? "" : name.trim();
        if (cleanName.isEmpty() || cleanName.length() > MAX_NAME_LENGTH) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "Give the image a name of up to 80 characters");
        }
        ImageFacts facts = ImageInspector.inspect(bytes);
        Optional<BannerImage> same = repository.findBySha256(facts.sha256());
        if (same.isPresent()) {
            return BannerImageResponse.from(same.get());
        }
        if (repository.existsByName(cleanName)) {
            throw new ApiException(ErrorCode.IMAGE_NAME_TAKEN);
        }
        BannerImage image = BannerImage.create(cleanName, facts, bytes, actorUserId, Instant.now(clock));
        return BannerImageResponse.from(repository.saveAndFlush(image));
    }

    @Transactional(readOnly = true)
    public List<BannerImageResponse> list() {
        return repository.summaries().stream().map(BannerImageResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public BannerImage content(UUID imageId) {
        return repository.findById(imageId)
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "Image not found"));
    }

    @Transactional(readOnly = true)
    public void requireExists(UUID imageId) {
        if (!repository.existsById(imageId)) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "Pick an image that has been uploaded");
        }
    }
}
