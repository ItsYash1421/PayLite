package com.genzpay.merchant.repository;

import com.genzpay.merchant.domain.Merchant;
import com.genzpay.merchant.domain.MerchantStatus;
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

public interface MerchantRepository extends JpaRepository<Merchant, UUID> {

    Page<Merchant> findByStatus(MerchantStatus status, Pageable pageable);

    Optional<Merchant> findByHandle(String handle);

    boolean existsByHandle(String handle);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select m from Merchant m where m.id = :id")
    Optional<Merchant> findByIdForUpdate(@Param("id") UUID id);

    @Query("select m.status as status, count(m) as total from Merchant m group by m.status")
    List<StatusCount> countByStatus();

    @Query("select min(m.kycSubmittedAt) from Merchant m where m.status = :status")
    Instant oldestSubmittedAt(@Param("status") MerchantStatus status);

    interface StatusCount {

        MerchantStatus getStatus();

        long getTotal();
    }
}
