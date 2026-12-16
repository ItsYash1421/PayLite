package com.genzpay.reconciliation.repository;

import com.genzpay.reconciliation.domain.ReconciliationMismatch;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ReconciliationMismatchRepository extends JpaRepository<ReconciliationMismatch, UUID> {

    List<ReconciliationMismatch> findByRunIdOrderByKindAscCreatedAtAsc(UUID runId);

    long countByResolvedAtIsNull();

    @Query("select m.runId, count(m) from ReconciliationMismatch m where m.runId in :runIds and m.resolvedAt is null"
            + " group by m.runId")
    List<Object[]> countOpenByRun(@Param("runIds") List<UUID> runIds);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select m from ReconciliationMismatch m where m.id = :id")
    Optional<ReconciliationMismatch> findByIdForUpdate(@Param("id") UUID id);
}
