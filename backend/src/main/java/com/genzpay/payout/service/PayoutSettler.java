package com.genzpay.payout.service;

import com.genzpay.account.domain.AccountType;
import com.genzpay.account.service.AccountService;
import com.genzpay.ledger.domain.JournalDraft;
import com.genzpay.ledger.domain.JournalType;
import com.genzpay.ledger.service.LedgerService;
import com.genzpay.payout.domain.Payout;
import com.genzpay.payout.domain.PayoutStatus;
import com.genzpay.payout.repository.PayoutRepository;
import java.time.Clock;
import java.util.List;
import java.util.UUID;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;

@Component
public class PayoutSettler {

    private final PayoutRepository payoutRepository;
    private final AccountService accountService;
    private final LedgerService ledgerService;
    private final BankReferences bankReferences;
    private final PayoutProperties properties;
    private final TransactionTemplate transactions;
    private final Clock clock;
    private final PayoutWebhooks webhooks;

    public PayoutSettler(PayoutRepository payoutRepository, AccountService accountService, LedgerService ledgerService,
            BankReferences bankReferences, PayoutProperties properties, TransactionTemplate transactions, Clock clock,
            PayoutWebhooks webhooks) {
        this.payoutRepository = payoutRepository;
        this.accountService = accountService;
        this.ledgerService = ledgerService;
        this.bankReferences = bankReferences;
        this.properties = properties;
        this.transactions = transactions;
        this.clock = clock;
        this.webhooks = webhooks;
    }

    @Scheduled(fixedDelayString = "${genzpay.payouts.settle-interval}",
            initialDelayString = "${genzpay.payouts.settle-interval}")
    public void settleDuePayouts() {
        settleDue();
    }

    public int settleDue() {
        List<UUID> due = payoutRepository.findIdsDue(PayoutStatus.PROCESSING,
                clock.instant().minus(properties.settleAfter()));
        due.forEach(id -> transactions.executeWithoutResult(status -> settle(id)));
        return due.size();
    }

    private void settle(UUID payoutId) {
        Payout payout = payoutRepository.findByIdForUpdate(payoutId).orElseThrow();
        if (payout.getStatus() != PayoutStatus.PROCESSING) {
            return;
        }
        ledgerService.post(JournalDraft.builder(JournalType.PAYOUT_SETTLEMENT, "payout-settlement:" + payoutId)
                .description("Bank confirmed payout")
                .debit(accountService.systemAccount(AccountType.PAYOUT_CLEARING).getId(), payout.amount())
                .credit(accountService.systemAccount(AccountType.GATEWAY_CLEARING).getId(), payout.amount())
                .build());
        payout.markPaid(bankReferences.next(), clock.instant());
        payoutRepository.saveAndFlush(payout);
        webhooks.payoutPaid(payout);
    }
}
