package com.genzpay.ledger;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.genzpay.account.domain.Account;
import com.genzpay.account.domain.AccountType;
import com.genzpay.account.service.AccountService;
import com.genzpay.common.error.ApiException;
import com.genzpay.common.error.ErrorCode;
import com.genzpay.common.money.Money;
import com.genzpay.ledger.domain.JournalDraft;
import com.genzpay.ledger.domain.JournalType;
import com.genzpay.ledger.repository.PostingRepository;
import com.genzpay.ledger.service.LedgerService;
import com.genzpay.support.IntegrationTest;
import com.genzpay.support.TestUsers;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.support.TransactionTemplate;

@IntegrationTest
class LedgerIT {

    @Autowired
    private LedgerService ledgerService;

    @Autowired
    private AccountService accountService;

    @Autowired
    private PostingRepository postingRepository;

    @Autowired
    private TestUsers testUsers;

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private TransactionTemplate transactionTemplate;

    private Account wallet;
    private Account settlement;
    private Account clearing;

    @BeforeEach
    void openAccounts() {
        wallet = accountService.walletOf(testUsers.customer().user().id());
        settlement = accountService.settlementOf(testUsers.merchant().user().merchantId());
        clearing = accountService.systemAccount(AccountType.GATEWAY_CLEARING);
    }

    @Test
    void topUpAndPaymentMoveBalancesAndKeepTheLedgerAtZero() {
        topUp(Money.ofRupees(500));
        pay(Money.ofRupees(120), "pay-" + UUID.randomUUID());

        assertThat(ledgerService.balanceOf(wallet)).isEqualTo(Money.ofRupees(380));
        assertThat(ledgerService.balanceOf(settlement)).isEqualTo(Money.ofRupees(120));
        assertThat(postingRepository.sumAll()).isZero();
    }

    @Test
    void paymentLargerThanTheBalanceIsRejectedAndPostsNothing() {
        topUp(Money.ofRupees(50));

        assertThatThrownBy(() -> pay(Money.ofRupees(51), "pay-" + UUID.randomUUID()))
                .isInstanceOf(ApiException.class)
                .satisfies(ex -> assertThat(((ApiException) ex).code()).isEqualTo(ErrorCode.INSUFFICIENT_FUNDS));
        assertThat(ledgerService.balanceOf(wallet)).isEqualTo(Money.ofRupees(50));
        assertThat(ledgerService.balanceOf(settlement)).isEqualTo(Money.ZERO);
    }

    @Test
    void journalReferenceCanBeUsedOnlyOnce() {
        topUp(Money.ofRupees(100));
        String reference = "pay-" + UUID.randomUUID();
        pay(Money.ofRupees(10), reference);

        assertThatThrownBy(() -> pay(Money.ofRupees(10), reference))
                .isInstanceOf(ApiException.class)
                .satisfies(ex -> assertThat(((ApiException) ex).code()).isEqualTo(ErrorCode.DUPLICATE_REFERENCE));
        assertThat(ledgerService.balanceOf(wallet)).isEqualTo(Money.ofRupees(90));
    }

    @Test
    void databaseRejectsAnUnbalancedJournalThatBypassesTheService() {
        UUID journalId = UUID.randomUUID();

        assertThatThrownBy(() -> transactionTemplate.executeWithoutResult(status -> {
            jdbc.update("insert into journal_entries (id, type, reference) values (?, 'ADJUSTMENT', ?)",
                    journalId, "raw-" + journalId);
            jdbc.update("insert into postings (id, journal_id, account_id, amount_paise) values (?, ?, ?, ?)",
                    UUID.randomUUID(), journalId, clearing.getId(), 500L);
            jdbc.update("insert into postings (id, journal_id, account_id, amount_paise) values (?, ?, ?, ?)",
                    UUID.randomUUID(), journalId, wallet.getId(), -400L);
        })).rootCause().hasMessageContaining("is unbalanced");
        assertThat(postingRepository.sumAll()).isZero();
    }

    @Test
    void postedRowsCannotBeChangedOrDeleted() {
        topUp(Money.ofRupees(10));

        assertThatThrownBy(() -> jdbc.update("update postings set amount_paise = amount_paise * 2 where account_id = ?",
                wallet.getId())).rootCause().hasMessageContaining("append-only");
        assertThatThrownBy(() -> jdbc.update("delete from postings where account_id = ?", wallet.getId()))
                .rootCause().hasMessageContaining("append-only");
    }

    @ParameterizedTest(name = "100 parallel spends of ₹{0} on a ₹1,000 wallet")
    @CsvSource({"100, 10, 0", "15, 66, 10"})
    void parallelSpendsNeverOverdrawTheWallet(long spendRupees, int expectedSuccesses, long expectedLeftRupees)
            throws Exception {
        topUp(Money.ofRupees(1_000));
        int attempts = 100;
        ExecutorService pool = Executors.newFixedThreadPool(32);
        CountDownLatch start = new CountDownLatch(1);
        List<Future<Boolean>> results = new ArrayList<>();
        for (int i = 0; i < attempts; i++) {
            results.add(pool.submit(() -> {
                start.await();
                try {
                    pay(Money.ofRupees(spendRupees), "pay-" + UUID.randomUUID());
                    return true;
                } catch (ApiException ex) {
                    assertThat(ex.code()).isEqualTo(ErrorCode.INSUFFICIENT_FUNDS);
                    return false;
                }
            }));
        }
        start.countDown();
        int successes = 0;
        for (Future<Boolean> result : results) {
            if (result.get()) {
                successes++;
            }
        }
        pool.shutdown();

        assertThat(successes).isEqualTo(expectedSuccesses);
        assertThat(ledgerService.balanceOf(wallet)).isEqualTo(Money.ofRupees(expectedLeftRupees));
        assertThat(ledgerService.balanceOf(settlement))
                .isEqualTo(Money.ofRupees(spendRupees * expectedSuccesses));
        assertThat(postingRepository.sumAll()).isZero();
    }

    private void topUp(Money amount) {
        ledgerService.post(JournalDraft.builder(JournalType.WALLET_TOP_UP, "topup-" + UUID.randomUUID())
                .debit(clearing.getId(), amount)
                .credit(wallet.getId(), amount)
                .build());
    }

    private void pay(Money amount, String reference) {
        ledgerService.post(JournalDraft.builder(JournalType.WALLET_PAYMENT, reference)
                .debit(wallet.getId(), amount)
                .credit(settlement.getId(), amount)
                .build());
    }
}
