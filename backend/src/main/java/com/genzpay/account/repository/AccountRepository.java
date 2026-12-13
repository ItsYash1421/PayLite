package com.genzpay.account.repository;

import com.genzpay.account.domain.Account;
import com.genzpay.account.domain.AccountType;
import jakarta.persistence.LockModeType;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AccountRepository extends JpaRepository<Account, UUID> {

    Optional<Account> findByOwnerUserIdAndType(UUID ownerUserId, AccountType type);

    Optional<Account> findByMerchantIdAndType(UUID merchantId, AccountType type);

    Optional<Account> findByCode(String code);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select a from Account a where a.id = :id")
    Optional<Account> findByIdForUpdate(@Param("id") UUID id);
}
