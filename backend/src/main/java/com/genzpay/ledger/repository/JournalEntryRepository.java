package com.genzpay.ledger.repository;

import com.genzpay.ledger.domain.JournalEntry;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface JournalEntryRepository extends JpaRepository<JournalEntry, UUID> {

    boolean existsByReference(String reference);
}
