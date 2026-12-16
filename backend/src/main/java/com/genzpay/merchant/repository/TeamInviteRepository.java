package com.genzpay.merchant.repository;

import com.genzpay.merchant.domain.TeamInvite;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface TeamInviteRepository extends JpaRepository<TeamInvite, UUID> {

    List<TeamInvite> findByMerchantIdOrderByCreatedAtDesc(UUID merchantId);

    List<TeamInvite> findByMerchantIdAndEmail(UUID merchantId, String email);

    Optional<TeamInvite> findByTokenHash(String tokenHash);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select i from TeamInvite i where i.tokenHash = :tokenHash")
    Optional<TeamInvite> findByTokenHashForUpdate(@Param("tokenHash") String tokenHash);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select i from TeamInvite i where i.id = :id")
    Optional<TeamInvite> findByIdForUpdate(@Param("id") UUID id);
}
