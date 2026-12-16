package com.genzpay.payment.service;

import com.genzpay.account.domain.Account;
import com.genzpay.account.domain.AccountType;
import com.genzpay.account.service.AccountService;
import com.genzpay.common.error.ApiException;
import com.genzpay.common.error.ErrorCode;
import com.genzpay.common.money.Money;
import com.genzpay.common.security.AuthenticatedUser;
import com.genzpay.ledger.domain.JournalDraft;
import com.genzpay.ledger.domain.JournalType;
import com.genzpay.ledger.service.LedgerService;
import com.genzpay.payment.api.RefundRequest;
import com.genzpay.payment.api.RefundResponse;
import com.genzpay.payment.domain.Payment;
import com.genzpay.payment.domain.PaymentKind;
import com.genzpay.payment.domain.PaymentStatus;
import com.genzpay.payment.domain.Refund;
import com.genzpay.payment.repository.PaymentRepository;
import com.genzpay.payment.repository.RefundRepository;
import com.genzpay.reward.service.RewardIssuer;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class RefundService {

    private final PaymentRepository paymentRepository;
    private final RefundRepository refundRepository;
    private final AccountService accountService;
    private final LedgerService ledgerService;
    private final RewardIssuer rewards;
    private final PaymentWebhooks webhooks;

    public RefundService(PaymentRepository paymentRepository, RefundRepository refundRepository,
            AccountService accountService, LedgerService ledgerService, RewardIssuer rewards,
            PaymentWebhooks webhooks) {
        this.paymentRepository = paymentRepository;
        this.refundRepository = refundRepository;
        this.accountService = accountService;
        this.ledgerService = ledgerService;
        this.rewards = rewards;
        this.webhooks = webhooks;
    }

    @Transactional
    public RefundResponse refund(AuthenticatedUser merchantUser, UUID paymentId, RefundRequest request) {
        Payment payment = paymentRepository.findByIdForUpdate(paymentId)
                .filter(candidate -> candidate.getKind() == PaymentKind.MERCHANT_PAYMENT)
                .filter(candidate -> candidate.belongsToMerchant(merchantUser.merchantId()))
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "Payment not found"));
        Money amount = Money.ofPaise(request.amountPaise());
        Money feeReversed = payment.refund(amount, request.reason());
        Refund refund = refundRepository.saveAndFlush(
                new Refund(payment.getId(), amount, feeReversed, request.reason(), merchantUser.userId()));
        ledgerService.post(refundJournal(refund, payment, amount, feeReversed));
        paymentRepository.saveAndFlush(payment);
        webhooks.refundCreated(refund, payment);
        if (payment.getStatus() == PaymentStatus.REFUNDED) {
            rewards.voidForRefundedPayment(payment.getId());
        }
        return RefundResponse.from(refund);
    }

    private JournalDraft refundJournal(Refund refund, Payment payment, Money amount, Money feeReversed) {
        Account settlement = accountService.settlementOf(payment.getMerchantId());
        Account wallet = accountService.walletOf(payment.getCustomerUserId());
        Money fromMerchant = amount.minus(feeReversed);
        JournalDraft.Builder journal = JournalDraft.builder(JournalType.REFUND, "refund:" + refund.getId())
                .description("Refund of payment " + payment.getId())
                .credit(wallet.getId(), amount);
        if (fromMerchant.isPositive()) {
            journal.debit(settlement.getId(), fromMerchant);
        }
        if (feeReversed.isPositive()) {
            journal.debit(accountService.systemAccount(AccountType.FEES).getId(), feeReversed);
        }
        return journal.build();
    }
}
