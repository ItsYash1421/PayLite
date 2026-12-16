package com.genzpay.webhook.repository;

import com.genzpay.webhook.domain.WebhookEventRecord;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface WebhookEventRecordRepository extends JpaRepository<WebhookEventRecord, UUID> {
}
