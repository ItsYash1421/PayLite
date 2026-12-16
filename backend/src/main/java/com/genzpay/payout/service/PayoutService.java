package com.genzpay.payout.service;

import com.genzpay.account.domain.AccountType;
import com.genzpay.account.service.AccountService;
import com.genzpay.common.error.ApiException;
import com.genzpay.common.error.ErrorCode;
import com.genzpay.common.money.Money;
import com.genzpay.common.pagination.PageResponse;
import com.genzpay.common.security.AuthenticatedUser;
import com.genzpay.ledger.domain.JournalDraft;
import com.genzpay.ledger.domain.JournalType;
import com.genzpay.ledger.service.LedgerService;
import com.genzpay.merchant.domain.KycDetails;
import com.genzpay.merchant.domain.Merchant;
import com.genzpay.merchant.domain.MerchantKyc;
import com.genzpay.merchant.repository.MerchantKycRepository;
import com.genzpay.merchant.repository.MerchantRepository;
import com.genzpay.payout.api.AdminPayoutResponse;
import com.genzpay.payout.api.PayoutResponse;
import com.genzpay.payout.domain.Payout;
import com.genzpay.payout.domain.PayoutStatus;
import com.genzpay.payout.repository.PayoutRepository;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PayoutService {

    private final PayoutRepository payoutRepository;
    private final MerchantRepository merchantRepository;
    private final MerchantKycRepository kycRepository;
    private final AccountService accountService;
    private final LedgerService ledgerService;
    private final PayoutWebhooks webhooks;

    public PayoutService(PayoutRepository payoutRepository, MerchantRepository merchantRepository,
            MerchantKycRepository kycRepository, AccountService accountService, LedgerService ledgerService,
            PayoutWebhooks webhooks) {
        this.payoutRepository = payoutRepository;
        this.merchantRepository = merchantRepository;
        this.kycRepository = kycRepository;
        this.accountService = accountService;
        this.ledgerService = ledgerService;
        this.webhooks = webhooks;
    }

    @Transactional
    public PayoutResponse request(AuthenticatedUser user, long amountPaise) {
        Merchant merchant = merchantRepository.findById(user.merchantId())
                .filter(Merchant::isActive)
                .orElseThrow(() -> new ApiException(ErrorCode.MERCHANT_NOT_ACTIVE,
                        "Payouts are available once your business is active"));
        KycDetails bank = kycRepository.findById(merchant.getId())
                .map(MerchantKyc::details)
                .orElseThrow(() -> new ApiException(ErrorCode.INVALID_MERCHANT_STATE,
                        "Add bank details before withdrawing"));
        Money amount = Money.ofPaise(amountPaise);
        Payout payout = payoutRepository.saveAndFlush(
                Payout.requested(merchant.getId(), amount, bank.accountLast4(), bank.ifsc(), user.userId()));
        ledgerService.post(JournalDraft.builder(JournalType.PAYOUT, "payout:" + payout.getId())
                .description("Payout to bank account ending " + bank.accountLast4())
                .debit(accountService.settlementOf(merchant.getId()).getId(), amount)
                .credit(accountService.systemAccount(AccountType.PAYOUT_CLEARING).getId(), amount)
                .build());
        webhooks.payoutCreated(payout);
        return PayoutResponse.from(payout);
    }

    @Transactional(readOnly = true)
    public PageResponse<PayoutResponse> merchantPayouts(UUID merchantId, Pageable pageable) {
        return PageResponse.of(payoutRepository.findByMerchantId(merchantId, pageable), PayoutResponse::from);
    }

    @Transactional(readOnly = true)
    public PageResponse<AdminPayoutResponse> allPayouts(PayoutStatus status, Pageable pageable) {
        Page<Payout> page = status == null
                ? payoutRepository.findAll(pageable)
                : payoutRepository.findByStatus(status, pageable);
        Map<UUID, String> names = merchantRepository.findAllById(page.getContent().stream()
                        .map(Payout::getMerchantId)
                        .collect(Collectors.toSet()))
                .stream()
                .collect(Collectors.toMap(Merchant::getId, Merchant::getName));
        return PageResponse.of(page, payout -> AdminPayoutResponse.from(payout, names.get(payout.getMerchantId())));
    }
}
