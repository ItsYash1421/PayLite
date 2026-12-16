package com.genzpay.auth.repository;

import com.genzpay.auth.domain.PaymentPin;
import jakarta.persistence.LockModeType;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PaymentPinRepository extends JpaRepository<PaymentPin, UUID> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select pin from PaymentPin pin where pin.userId = :userId")
    Optional<PaymentPin> findByUserIdForUpdate(@Param("userId") UUID userId);
}
