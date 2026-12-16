package com.genzpay.reconciliation.service;

import com.genzpay.common.error.ApiException;
import com.genzpay.reconciliation.domain.RunTrigger;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
public class ReconciliationScheduler {

    private static final Logger log = LoggerFactory.getLogger(ReconciliationScheduler.class);

    private final ReconciliationService service;

    public ReconciliationScheduler(ReconciliationService service) {
        this.service = service;
    }

    @Scheduled(cron = "${genzpay.reconciliation.cron}", zone = "${genzpay.dashboard.timezone}")
    public void reconcileYesterday() {
        try {
            service.run(service.yesterday(), RunTrigger.SCHEDULED, null);
        } catch (ApiException ex) {
            log.warn("Scheduled reconciliation skipped: {}", ex.getMessage());
        }
    }
}
