package com.genzpay.reward.repository;

import com.genzpay.reward.domain.CoinRedemption;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface CoinRedemptionRepository extends JpaRepository<CoinRedemption, UUID> {

    @Query("select coalesce(sum(r.coins), 0) from CoinRedemption r where r.userId = :userId")
    long sumRedeemedCoins(@Param("userId") UUID userId);
}
