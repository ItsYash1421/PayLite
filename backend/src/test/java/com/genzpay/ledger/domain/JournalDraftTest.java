package com.genzpay.ledger.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.genzpay.common.error.ApiException;
import com.genzpay.common.error.ErrorCode;
import com.genzpay.common.money.Money;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class JournalDraftTest {

    private final UUID wallet = UUID.randomUUID();
    private final UUID merchant = UUID.randomUUID();
    private final UUID fees = UUID.randomUUID();

    @Test
    void balancedJournalKeepsSignedLinesThatSumToZero() {
        JournalDraft draft = JournalDraft.builder(JournalType.WALLET_PAYMENT, "pay-1")
                .debit(wallet, Money.ofRupees(100))
                .credit(merchant, Money.ofRupees(98))
                .credit(fees, Money.ofRupees(2))
                .build();

        assertThat(draft.lines()).extracting(PostingLine::amountPaise).containsExactly(10_000L, -9_800L, -200L);
        assertThat(draft.lines().stream().mapToLong(PostingLine::amountPaise).sum()).isZero();
        assertThat(draft.accountIds()).containsExactlyInAnyOrder(wallet, merchant, fees);
    }

    @Test
    void unbalancedJournalIsRejected() {
        var builder = JournalDraft.builder(JournalType.WALLET_PAYMENT, "pay-2")
                .debit(wallet, Money.ofRupees(100))
                .credit(merchant, Money.ofRupees(99));

        assertRejected(builder::build, ErrorCode.UNBALANCED_JOURNAL);
    }

    @Test
    void singlePostingIsRejected() {
        var builder = JournalDraft.builder(JournalType.ADJUSTMENT, "adj-1").debit(wallet, Money.ofRupees(1));

        assertRejected(builder::build, ErrorCode.INVALID_JOURNAL);
    }

    @Test
    void zeroOrNegativeAmountsAreRejected() {
        var builder = JournalDraft.builder(JournalType.ADJUSTMENT, "adj-2");

        assertRejected(() -> builder.debit(wallet, Money.ZERO), ErrorCode.INVALID_JOURNAL);
        assertRejected(() -> builder.credit(wallet, Money.ofPaise(-5)), ErrorCode.INVALID_JOURNAL);
    }

    @Test
    void sameAccountTwiceIsRejected() {
        var builder = JournalDraft.builder(JournalType.ADJUSTMENT, "adj-3")
                .debit(wallet, Money.ofRupees(1))
                .credit(wallet, Money.ofRupees(1));

        assertRejected(builder::build, ErrorCode.INVALID_JOURNAL);
    }

    @Test
    void blankOrOversizedReferenceIsRejected() {
        assertRejected(() -> balanced(" ").build(), ErrorCode.INVALID_JOURNAL);
        assertRejected(() -> balanced("r".repeat(JournalDraft.MAX_REFERENCE_LENGTH + 1)).build(),
                ErrorCode.INVALID_JOURNAL);
    }

    private JournalDraft.Builder balanced(String reference) {
        return JournalDraft.builder(JournalType.ADJUSTMENT, reference)
                .debit(wallet, Money.ofRupees(1))
                .credit(merchant, Money.ofRupees(1));
    }

    private static void assertRejected(Runnable action, ErrorCode code) {
        assertThatThrownBy(action::run)
                .isInstanceOf(ApiException.class)
                .satisfies(ex -> assertThat(((ApiException) ex).code()).isEqualTo(code));
    }
}
