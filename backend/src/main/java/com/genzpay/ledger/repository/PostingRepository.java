package com.genzpay.ledger.repository;

import com.genzpay.ledger.domain.Posting;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PostingRepository extends JpaRepository<Posting, UUID> {

    @Query("select coalesce(sum(p.amountPaise), 0) from Posting p where p.accountId = :accountId")
    long sumByAccountId(@Param("accountId") UUID accountId);

    @Query("select coalesce(sum(p.amountPaise), 0) from Posting p")
    long sumAll();
}
