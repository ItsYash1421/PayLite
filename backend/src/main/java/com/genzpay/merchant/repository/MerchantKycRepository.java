package com.genzpay.merchant.repository;

import com.genzpay.merchant.domain.MerchantKyc;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MerchantKycRepository extends JpaRepository<MerchantKyc, UUID> {
}
