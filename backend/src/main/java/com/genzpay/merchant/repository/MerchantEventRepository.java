package com.genzpay.merchant.repository;

import com.genzpay.merchant.domain.MerchantEvent;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MerchantEventRepository extends JpaRepository<MerchantEvent, UUID> {

    List<MerchantEvent> findByMerchantIdOrderByCreatedAtDesc(UUID merchantId);
}
