package com.genzpay.appconfig.repository;

import com.genzpay.appconfig.domain.Banner;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BannerRepository extends JpaRepository<Banner, UUID> {

    List<Banner> findAllByOrderByPriorityDescUpdatedAtDesc();

    List<Banner> findByActiveTrueOrderByPriorityDescUpdatedAtDesc();
}
