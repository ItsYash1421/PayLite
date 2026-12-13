package com.genzpay.ledger.service;

import com.genzpay.account.domain.Account;
import com.genzpay.account.service.AccountService;
import com.genzpay.common.error.ApiException;
import com.genzpay.common.error.ErrorCode;
import com.genzpay.common.money.Money;
import com.genzpay.ledger.domain.JournalDraft;
import com.genzpay.ledger.domain.JournalEntry;
import com.genzpay.ledger.domain.PostingLine;
import com.genzpay.ledger.repository.JournalEntryRepository;
import com.genzpay.ledger.repository.PostingRepository;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class LedgerService {

    private final AccountService accountService;
    private final JournalEntryRepository journalRepository;
    private final PostingRepository postingRepository;

    public LedgerService(AccountService accountService, JournalEntryRepository journalRepository,
            PostingRepository postingRepository) {
        this.accountService = accountService;
        this.journalRepository = journalRepository;
        this.postingRepository = postingRepository;
    }

    @Transactional
    public JournalEntry post(JournalDraft draft) {
        Map<UUID, Account> accounts = loadAccounts(draft);
        draft.lines().stream()
                .filter(line -> reducesGuardedBalance(accounts.get(line.accountId()), line))
                .sorted(Comparator.comparing(PostingLine::accountId))
                .forEach(line -> assertCovered(accounts.get(line.accountId()), line));
        if (journalRepository.existsByReference(draft.reference())) {
            throw duplicateReference();
        }
        try {
            return journalRepository.saveAndFlush(JournalEntry.from(draft));
        } catch (DataIntegrityViolationException ex) {
            throw duplicateReference();
        }
    }

    @Transactional(readOnly = true)
    public Money balanceOf(Account account) {
        long net = postingRepository.sumByAccountId(account.getId());
        return Money.ofPaise(account.getType().balanceFromSignedPaise(net));
    }

    private Map<UUID, Account> loadAccounts(JournalDraft draft) {
        List<Account> found = accountService.findAll(draft.accountIds());
        if (found.size() != draft.accountIds().size()) {
            throw new ApiException(ErrorCode.INVALID_JOURNAL, "Journal refers to an unknown account");
        }
        if (found.stream().anyMatch(account -> !Money.CURRENCY.equals(account.getCurrency()))) {
            throw new ApiException(ErrorCode.INVALID_JOURNAL, "Journal accounts must all be in " + Money.CURRENCY);
        }
        return found.stream().collect(Collectors.toMap(Account::getId, Function.identity()));
    }

    private static boolean reducesGuardedBalance(Account account, PostingLine line) {
        return !account.getType().negativeAllowed()
                && account.getType().balanceFromSignedPaise(line.amountPaise()) < 0;
    }

    private void assertCovered(Account account, PostingLine line) {
        accountService.lockForUpdate(account.getId());
        Money balance = balanceOf(account);
        Money change = Money.ofPaise(account.getType().balanceFromSignedPaise(line.amountPaise()));
        if (balance.plus(change).isNegative()) {
            throw new ApiException(ErrorCode.INSUFFICIENT_FUNDS);
        }
    }

    private static ApiException duplicateReference() {
        return new ApiException(ErrorCode.DUPLICATE_REFERENCE);
    }
}
