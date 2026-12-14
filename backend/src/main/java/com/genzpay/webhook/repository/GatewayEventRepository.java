package com.genzpay.webhook.repository;

import com.genzpay.webhook.domain.GatewayEvent;
import com.genzpay.webhook.domain.WebhookOutcome;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface GatewayEventRepository extends JpaRepository<GatewayEvent, String> {

    @Modifying
    @Query(value = """
            insert into gateway_events (id, provider, type, payload)
            values (:id, :provider, :type, :payload)
            on conflict (id) do nothing
            """, nativeQuery = true)
    int insertIfAbsent(@Param("id") String id, @Param("provider") String provider, @Param("type") String type,
            @Param("payload") String payload);

    @Modifying
    @Query("update GatewayEvent e set e.outcome = :outcome where e.id = :id")
    int recordOutcome(@Param("id") String id, @Param("outcome") WebhookOutcome outcome);
}
