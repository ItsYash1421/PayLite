package com.genzpay.appconfig.repository;

import com.genzpay.appconfig.domain.BannerImage;
import com.genzpay.appconfig.domain.BannerImageSummary;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface BannerImageRepository extends JpaRepository<BannerImage, UUID> {

    @Query("select new com.genzpay.appconfig.domain.BannerImageSummary(i.id, i.name, i.contentType, i.width, "
            + "i.height, i.sizeBytes, i.createdAt) from BannerImage i order by i.createdAt desc")
    List<BannerImageSummary> summaries();

    Optional<BannerImage> findBySha256(String sha256);

    boolean existsByName(String name);
}
