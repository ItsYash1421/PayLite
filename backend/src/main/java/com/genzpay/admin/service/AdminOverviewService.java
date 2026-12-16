package com.genzpay.admin.service;

import com.genzpay.account.domain.AccountType;
import com.genzpay.account.service.AccountService;
import com.genzpay.admin.api.AdminOverviewResponse;
import com.genzpay.ledger.service.LedgerService;
import com.genzpay.merchant.domain.MerchantStatus;
import com.genzpay.merchant.repository.MerchantRepository;
import com.genzpay.payout.domain.PayoutStatus;
import com.genzpay.payout.repository.PayoutRepository;
import java.util.Arrays;
import java.util.EnumMap;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminOverviewService {

    private final MerchantRepository merchantRepository;
    private final PayoutRepository payoutRepository;
    private final AccountService accountService;
    private final LedgerService ledgerService;

    public AdminOverviewService(MerchantRepository merchantRepository, PayoutRepository payoutRepository,
            AccountService accountService, LedgerService ledgerService) {
        this.merchantRepository = merchantRepository;
        this.payoutRepository = payoutRepository;
        this.accountService = accountService;
        this.ledgerService = ledgerService;
    }

    @Transactional(readOnly = true)
    public AdminOverviewResponse overview() {
        Map<MerchantStatus, Long> counts = new EnumMap<>(MerchantStatus.class);
        Arrays.stream(MerchantStatus.values()).forEach(status -> counts.put(status, 0L));
        merchantRepository.countByStatus().forEach(row -> counts.put(row.getStatus(), row.getTotal()));
        return new AdminOverviewResponse(counts,
                merchantRepository.oldestSubmittedAt(MerchantStatus.UNDER_REVIEW),
                systemBalance(AccountType.FEES),
                systemBalance(AccountType.GATEWAY_CLEARING),
                systemBalance(AccountType.PAYOUT_CLEARING),
                payoutRepository.countByStatus(PayoutStatus.PROCESSING));
    }

    private long systemBalance(AccountType type) {
        return ledgerService.balanceOf(accountService.systemAccount(type)).paise();
    }
}
