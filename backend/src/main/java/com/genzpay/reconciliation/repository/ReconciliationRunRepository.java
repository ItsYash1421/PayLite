package com.genzpay.reconciliation.repository;

import com.genzpay.reconciliation.domain.ReconciliationRun;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ReconciliationRunRepository extends JpaRepository<ReconciliationRun, UUID> {
}
