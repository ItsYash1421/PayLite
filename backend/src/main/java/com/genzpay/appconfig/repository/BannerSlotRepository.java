package com.genzpay.appconfig.repository;

import com.genzpay.appconfig.domain.BannerPlacement;
import com.genzpay.appconfig.domain.BannerSlot;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BannerSlotRepository extends JpaRepository<BannerSlot, BannerPlacement> {
}
