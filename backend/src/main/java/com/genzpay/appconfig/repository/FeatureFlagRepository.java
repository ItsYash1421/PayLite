package com.genzpay.appconfig.repository;

import com.genzpay.appconfig.domain.FeatureFlag;
import com.genzpay.appconfig.domain.FeatureFlagKey;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FeatureFlagRepository extends JpaRepository<FeatureFlag, FeatureFlagKey> {
}
