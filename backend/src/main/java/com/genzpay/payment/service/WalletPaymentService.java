package com.genzpay.payment.service;

import com.genzpay.account.domain.Account;
import com.genzpay.appconfig.domain.FeatureFlagKey;
import com.genzpay.appconfig.service.FeatureFlagService;
import com.genzpay.account.domain.AccountType;
import com.genzpay.account.service.AccountService;
import com.genzpay.auth.service.PaymentPinService;
import com.genzpay.common.error.ApiException;
import com.genzpay.common.error.ErrorCode;
import com.genzpay.common.money.Money;
import com.genzpay.ledger.domain.JournalDraft;
import com.genzpay.ledger.domain.JournalType;
import com.genzpay.ledger.service.LedgerService;
import com.genzpay.merchant.service.MerchantService;
import com.genzpay.payment.api.CreatePaymentRequest;
import com.genzpay.payment.api.PaymentResponse;
import com.genzpay.payment.domain.Payment;
import com.genzpay.payment.repository.PaymentRepository;
import com.genzpay.reward.service.RewardIssuer;
import java.util.Optional;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

@Service
public class WalletPaymentService {

    private final AccountService accountService;
    private final MerchantService merchantService;
    private final LedgerService ledgerService;
    private final PaymentRepository paymentRepository;
    private final PaymentPolicy policy;
    private final TransactionTemplate transactions;
    private final PaymentPinService pinService;
    private final FeatureFlagService flags;
    private final RewardIssuer rewards;
    private final PaymentWebhooks webhooks;

    public WalletPaymentService(AccountService accountService, MerchantService merchantService,
            LedgerService ledgerService, PaymentRepository paymentRepository, PaymentPolicy policy,
            TransactionTemplate transactions, PaymentPinService pinService, FeatureFlagService flags,
            RewardIssuer rewards, PaymentWebhooks webhooks) {
        this.accountService = accountService;
        this.merchantService = merchantService;
        this.ledgerService = ledgerService;
        this.paymentRepository = paymentRepository;
        this.policy = policy;
        this.transactions = transactions;
        this.pinService = pinService;
        this.flags = flags;
        this.rewards = rewards;
        this.webhooks = webhooks;
    }

    public PaymentResponse pay(UUID customerUserId, CreatePaymentRequest request) {
        PaymentSetup setup = transactions.execute(status -> setUp(customerUserId, request));
        setup.refusal().ifPresent(refusal -> {
            throw refusal;
        });
        try {
            return transactions.execute(status -> settle(setup));
        } catch (ApiException ex) {
            return transactions.execute(status -> markFailed(setup.paymentId(), ex.code().name(), ex.getMessage(),
                    setup.merchantName()));
        } catch (RuntimeException ex) {
            transactions.executeWithoutResult(status -> markFailed(setup.paymentId(), ErrorCode.INTERNAL_ERROR.name(),
                    ErrorCode.INTERNAL_ERROR.defaultMessage(), setup.merchantName()));
            throw ex;
        }
    }

    private PaymentSetup setUp(UUID customerUserId, CreatePaymentRequest request) {
        flags.require(FeatureFlagKey.SCAN_PAY);
        Money amount = policy.requireAllowedAmount(request.amountPaise());
        String merchantName = merchantService.requireActive(request.merchantId()).getName();
        Optional<ApiException> refusal = pinService.attempt(customerUserId, request.pin());
        if (refusal.isPresent()) {
            return PaymentSetup.refused(refusal.get());
        }
        Account wallet = accountService.walletOf(customerUserId);
        Account settlement = accountService.settlementOf(request.merchantId());
        Account fees = accountService.systemAccount(AccountType.FEES);
        Money fee = policy.merchantFeeFor(amount);
        UUID paymentId = paymentRepository.save(
                Payment.merchantPayment(customerUserId, request.merchantId(), amount, fee, request.description()))
                .getId();
        return PaymentSetup.ready(paymentId, wallet, settlement, fees, merchantName);
    }

    private PaymentResponse settle(PaymentSetup setup) {
        Payment payment = lock(setup.paymentId());
        Account wallet = setup.wallet();
        Account settlement = setup.settlement();
        Account fees = setup.fees();
        Money net = payment.amount().minus(payment.fee());
        JournalDraft.Builder journal = JournalDraft.builder(JournalType.WALLET_PAYMENT, "payment:" + payment.getId())
                .description("Wallet payment to merchant")
                .debit(wallet.getId(), payment.amount())
                .credit(settlement.getId(), net);
        if (payment.fee().isPositive()) {
            journal.credit(fees.getId(), payment.fee());
        }
        ledgerService.post(journal.build());
        payment.succeed("Paid from wallet");
        PaymentResponse response = PaymentResponse.from(paymentRepository.saveAndFlush(payment), setup.merchantName());
        webhooks.paymentSettled(payment);
        return rewards.issueForPayment(payment.getCustomerUserId(), payment.getId(), payment.amount())
                .map(response::withRewardCard)
                .orElse(response);
    }

    private PaymentResponse markFailed(UUID paymentId, String code, String message, String merchantName) {
        Payment payment = lock(paymentId);
        payment.fail(code, message);
        PaymentResponse response = PaymentResponse.from(paymentRepository.saveAndFlush(payment), merchantName);
        webhooks.paymentSettled(payment);
        return response;
    }

    private Payment lock(UUID paymentId) {
        return paymentRepository.findByIdForUpdate(paymentId)
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "Payment not found"));
    }
}
