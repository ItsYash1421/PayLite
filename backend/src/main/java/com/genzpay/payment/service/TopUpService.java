package com.genzpay.payment.service;

import com.genzpay.account.domain.Account;
import com.genzpay.account.domain.AccountType;
import com.genzpay.account.service.AccountService;
import com.genzpay.appconfig.domain.FeatureFlagKey;
import com.genzpay.appconfig.service.FeatureFlagService;
import com.genzpay.common.error.ApiException;
import com.genzpay.common.error.ErrorCode;
import com.genzpay.common.money.Money;
import com.genzpay.ledger.domain.JournalDraft;
import com.genzpay.ledger.domain.JournalType;
import com.genzpay.ledger.service.LedgerService;
import com.genzpay.payment.api.CheckoutResponse;
import com.genzpay.payment.api.ConfirmTopUpRequest;
import com.genzpay.payment.api.PaymentResponse;
import com.genzpay.payment.api.TopUpRequest;
import com.genzpay.payment.api.TopUpResponse;
import com.genzpay.payment.domain.Payment;
import com.genzpay.payment.domain.PaymentKind;
import com.genzpay.payment.domain.PaymentStatus;
import com.genzpay.payment.gateway.GatewayOrder;
import com.genzpay.payment.gateway.GatewayPayment;
import com.genzpay.payment.gateway.PaymentGateway;
import com.genzpay.payment.gateway.RazorpaySignatures;
import com.genzpay.payment.repository.PaymentRepository;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

@Service
public class TopUpService {

    private static final String DEFAULT_FAILURE_CODE = "GATEWAY_FAILED";
    private static final String DEFAULT_FAILURE_MESSAGE = "Payment failed at the gateway";

    private final AccountService accountService;
    private final LedgerService ledgerService;
    private final PaymentRepository paymentRepository;
    private final PaymentPolicy policy;
    private final PaymentGateway gateway;
    private final RazorpaySignatures signatures;
    private final TransactionTemplate transactions;
    private final FeatureFlagService flags;

    public TopUpService(AccountService accountService, LedgerService ledgerService,
            PaymentRepository paymentRepository, PaymentPolicy policy, PaymentGateway gateway,
            RazorpaySignatures signatures, TransactionTemplate transactions, FeatureFlagService flags) {
        this.accountService = accountService;
        this.ledgerService = ledgerService;
        this.paymentRepository = paymentRepository;
        this.policy = policy;
        this.gateway = gateway;
        this.signatures = signatures;
        this.transactions = transactions;
        this.flags = flags;
    }

    public TopUpResponse create(UUID customerUserId, TopUpRequest request) {
        flags.require(FeatureFlagKey.ADD_MONEY);
        Money amount = policy.requireAllowedAmount(request.amountPaise());
        accountService.walletOf(customerUserId);
        UUID paymentId = transactions.execute(status -> paymentRepository.save(
                Payment.walletTopUp(customerUserId, amount, gateway.name())).getId());
        GatewayOrder order;
        try {
            order = gateway.createOrder(paymentId, amount);
        } catch (RuntimeException ex) {
            ApiException failure = ex instanceof ApiException api ? api : new ApiException(ErrorCode.GATEWAY_UNAVAILABLE);
            transactions.executeWithoutResult(status -> lock(paymentId)
                    .fail(failure.code().name(), failure.getMessage()));
            throw failure;
        }
        return transactions.execute(status -> {
            Payment payment = lock(paymentId);
            payment.attachGatewayOrder(order.orderId());
            PaymentResponse response = PaymentResponse.from(paymentRepository.saveAndFlush(payment));
            return new TopUpResponse(response, new CheckoutResponse(gateway.name(), gateway.publicKeyId(),
                    order.orderId(), amount.paise(), Money.CURRENCY));
        });
    }

    public PaymentResponse confirm(UUID customerUserId, UUID paymentId, ConfirmTopUpRequest request) {
        String orderId = transactions.execute(status -> paymentRepository.findById(paymentId)
                .filter(candidate -> candidate.getKind() == PaymentKind.WALLET_TOP_UP)
                .filter(candidate -> candidate.isOwnedByCustomer(customerUserId))
                .map(Payment::getGatewayOrderId)
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "Top-up not found")));
        boolean signed = request.razorpayOrderId().equals(orderId)
                && signatures.isValidCheckout(request.razorpayOrderId(), request.razorpayPaymentId(),
                        request.razorpaySignature());
        if (!signed) {
            throw new ApiException(ErrorCode.INVALID_GATEWAY_SIGNATURE);
        }
        Money expected = transactions.execute(status -> lock(paymentId).amount());
        GatewayPayment settled = gateway.captureIfAuthorized(request.razorpayPaymentId(), expected);
        if (!settled.isCaptured() || !settled.belongsTo(orderId)) {
            throw new ApiException(ErrorCode.PAYMENT_NOT_CAPTURED,
                    "Gateway payment is " + settled.status() + " and cannot be credited");
        }
        return transactions.execute(status -> {
            Payment payment = lock(paymentId);
            capture(payment, settled.id(), settled.amount(), "Confirmed by checkout");
            return PaymentResponse.from(paymentRepository.saveAndFlush(payment));
        });
    }

    @Transactional
    public boolean captureByOrder(String orderId, String gatewayPaymentId, Money captured) {
        return paymentRepository.findByGatewayOrderIdForUpdate(orderId)
                .map(payment -> {
                    capture(payment, gatewayPaymentId, captured, "Captured by gateway webhook");
                    return true;
                })
                .orElse(false);
    }

    @Transactional
    public boolean failByOrder(String orderId, String gatewayPaymentId, String code, String description) {
        return paymentRepository.findByGatewayOrderIdForUpdate(orderId)
                .map(payment -> {
                    if (payment.getStatus() == PaymentStatus.PENDING) {
                        payment.fail(orDefault(code, DEFAULT_FAILURE_CODE),
                                orDefault(description, DEFAULT_FAILURE_MESSAGE));
                    } else {
                        payment.note("Gateway reported " + gatewayPaymentId + " failed while " + payment.getStatus());
                    }
                    return true;
                })
                .orElse(false);
    }

    private void capture(Payment payment, String gatewayPaymentId, Money captured, String source) {
        if (payment.getStatus() == PaymentStatus.SUCCEEDED) {
            if (!gatewayPaymentId.equals(payment.getGatewayPaymentId())) {
                payment.note("Extra capture " + gatewayPaymentId + " on a paid order needs review");
            }
            return;
        }
        if (!captured.equals(payment.amount())) {
            payment.note("Captured " + captured.display() + " does not match " + payment.amount().display());
            return;
        }
        Account wallet = accountService.walletOf(payment.getCustomerUserId());
        Account clearing = accountService.systemAccount(AccountType.GATEWAY_CLEARING);
        ledgerService.post(JournalDraft.builder(JournalType.WALLET_TOP_UP, "payment:" + payment.getId())
                .description("Wallet top-up")
                .debit(clearing.getId(), payment.amount())
                .credit(wallet.getId(), payment.amount())
                .build());
        payment.captureByGateway(gatewayPaymentId, source);
    }

    private Payment lock(UUID paymentId) {
        return paymentRepository.findByIdForUpdate(paymentId)
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "Payment not found"));
    }

    private static String orDefault(String value, String fallback) {
        return value == null || value.isBlank() ? fallback : value;
    }
}
