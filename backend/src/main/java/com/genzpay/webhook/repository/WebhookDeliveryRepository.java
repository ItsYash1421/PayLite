package com.genzpay.webhook.repository;

import com.genzpay.webhook.domain.DeliveryStatus;
import com.genzpay.webhook.domain.WebhookDelivery;
import jakarta.persistence.LockModeType;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface WebhookDeliveryRepository extends JpaRepository<WebhookDelivery, UUID> {

    @Query("""
            select d from WebhookDelivery d
            where d.merchantId = :merchantId
              and (:status is null or d.status = :status)
              and (:endpointId is null or d.endpointId = :endpointId)
            """)
    Page<WebhookDelivery> search(@Param("merchantId") UUID merchantId, @Param("status") DeliveryStatus status,
            @Param("endpointId") UUID endpointId, Pageable pageable);

    Optional<WebhookDelivery> findByIdAndMerchantId(UUID id, UUID merchantId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select d from WebhookDelivery d where d.id = :id")
    Optional<WebhookDelivery> findByIdForUpdate(@Param("id") UUID id);
}
