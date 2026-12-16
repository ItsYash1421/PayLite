package com.genzpay.reward.repository;

import com.genzpay.reward.domain.RewardCard;
import com.genzpay.reward.domain.RewardCardStatus;
import jakarta.persistence.LockModeType;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface RewardCardRepository extends JpaRepository<RewardCard, UUID> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select c from RewardCard c where c.id = :id and c.userId = :userId")
    Optional<RewardCard> findOwnedForUpdate(@Param("id") UUID id, @Param("userId") UUID userId);

    Optional<RewardCard> findByPaymentId(UUID paymentId);

    boolean existsByPaymentId(UUID paymentId);

    Page<RewardCard> findByUserIdAndStatusNot(UUID userId, RewardCardStatus status, Pageable pageable);

    long countByUserIdAndStatus(UUID userId, RewardCardStatus status);

    @Query("select coalesce(sum(c.coins), 0) from RewardCard c where c.userId = :userId and c.status = 'REVEALED'")
    long sumRevealedCoins(@Param("userId") UUID userId);
}
