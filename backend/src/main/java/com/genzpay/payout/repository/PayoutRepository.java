package com.genzpay.payout.repository;

import com.genzpay.payout.domain.Payout;
import com.genzpay.payout.domain.PayoutStatus;
import jakarta.persistence.LockModeType;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PayoutRepository extends JpaRepository<Payout, UUID> {

    Page<Payout> findByMerchantId(UUID merchantId, Pageable pageable);

    Page<Payout> findByStatus(PayoutStatus status, Pageable pageable);

    long countByStatus(PayoutStatus status);

    @Query("select p.id from Payout p where p.status = :status and p.createdAt <= :cutoff order by p.createdAt")
    List<UUID> findIdsDue(@Param("status") PayoutStatus status, @Param("cutoff") Instant cutoff);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from Payout p where p.id = :id")
    Optional<Payout> findByIdForUpdate(@Param("id") UUID id);
}
