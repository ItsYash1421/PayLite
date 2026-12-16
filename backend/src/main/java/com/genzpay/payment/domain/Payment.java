package com.genzpay.payment.domain;

import com.genzpay.common.error.ApiException;
import com.genzpay.common.error.ErrorCode;
import com.genzpay.common.money.Money;
import com.genzpay.payment.live.PaymentChangeListener;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EntityListeners;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.UUID;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

@Entity
@EntityListeners(PaymentChangeListener.class)
@Table(name = "payments")
public class Payment {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private PaymentKind kind;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private PaymentStatus status;

    @Column(name = "amount_paise", nullable = false)
    private long amountPaise;

    @Column(name = "fee_paise", nullable = false)
    private long feePaise;

    @Column(name = "refunded_paise", nullable = false)
    private long refundedPaise;

    @Column(name = "fee_refunded_paise", nullable = false)
    private long feeRefundedPaise;

    @Column(nullable = false, length = 3)
    private String currency;

    @Column(name = "customer_user_id", nullable = false)
    private UUID customerUserId;

    @Column(name = "merchant_id")
    private UUID merchantId;

    @Column(length = 20)
    private String gateway;

    @Column(name = "gateway_order_id", length = 64)
    private String gatewayOrderId;

    @Column(name = "gateway_payment_id", length = 64)
    private String gatewayPaymentId;

    @Column(length = 255)
    private String description;

    @Column(name = "failure_code", length = 60)
    private String failureCode;

    @Column(name = "failure_message", length = 255)
    private String failureMessage;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @Version
    @Column(nullable = false)
    private long version;

    @OneToMany(mappedBy = "payment", cascade = {CascadeType.PERSIST, CascadeType.MERGE})
    @OrderBy("sequence")
    private List<PaymentEvent> events = new ArrayList<>();

    protected Payment() {
    }

    private Payment(PaymentKind kind, UUID customerUserId, UUID merchantId, Money amount, Money fee,
            String gateway, String description) {
        if (!amount.isPositive()) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "Payment amount must be positive");
        }
        this.kind = kind;
        this.status = PaymentStatus.CREATED;
        this.customerUserId = customerUserId;
        this.merchantId = merchantId;
        this.amountPaise = amount.paise();
        this.feePaise = fee.paise();
        this.currency = Money.CURRENCY;
        this.gateway = gateway;
        this.description = description;
        record(PaymentEventType.CREATED, null, PaymentStatus.CREATED, amount.paise(), null);
    }

    public static Payment merchantPayment(UUID customerUserId, UUID merchantId, Money amount, Money fee,
            String description) {
        return new Payment(PaymentKind.MERCHANT_PAYMENT, customerUserId, merchantId, amount, fee, null, description);
    }

    public static Payment walletTopUp(UUID customerUserId, Money amount, String gateway) {
        return new Payment(PaymentKind.WALLET_TOP_UP, customerUserId, null, amount, Money.ZERO, gateway,
                "Wallet top-up");
    }

    public void attachGatewayOrder(String orderId) {
        this.gatewayOrderId = orderId;
        moveTo(PaymentStatus.PENDING, null, "Gateway order " + orderId + " created");
    }

    public void succeed(String detail) {
        moveTo(PaymentStatus.SUCCEEDED, null, detail);
        this.failureCode = null;
        this.failureMessage = null;
    }

    public void captureByGateway(String gatewayPaymentId, String detail) {
        this.gatewayPaymentId = gatewayPaymentId;
        succeed(detail);
    }

    public void fail(String code, String message) {
        moveTo(PaymentStatus.FAILED, null, message);
        this.failureCode = code;
        this.failureMessage = message;
    }

    public Money refund(Money amount, String reason) {
        if (!status.isRefundable()) {
            throw new ApiException(ErrorCode.INVALID_PAYMENT_STATE, "A " + status + " payment cannot be refunded");
        }
        if (!amount.isPositive()) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "Refund amount must be positive");
        }
        if (refundable().isLessThan(amount)) {
            throw new ApiException(ErrorCode.REFUND_EXCEEDS_PAYMENT,
                    "Only " + refundable().display() + " can still be refunded");
        }
        refundedPaise = Math.addExact(refundedPaise, amount.paise());
        boolean fullyRefunded = refundedPaise == amountPaise;
        long feeShare = fullyRefunded
                ? feePaise - feeRefundedPaise
                : Math.multiplyExact(feePaise, amount.paise()) / amountPaise;
        feeRefundedPaise = Math.addExact(feeRefundedPaise, feeShare);
        moveTo(fullyRefunded ? PaymentStatus.REFUNDED : PaymentStatus.PARTIALLY_REFUNDED, amount.paise(),
                reason == null ? "Refunded " + amount.display() : reason);
        return Money.ofPaise(feeShare);
    }

    public void note(String detail) {
        record(PaymentEventType.NOTE, status, status, null, detail);
    }

    public Money amount() {
        return Money.ofPaise(amountPaise);
    }

    public Money fee() {
        return Money.ofPaise(feePaise);
    }

    public Money feeRefunded() {
        return Money.ofPaise(feeRefundedPaise);
    }

    public Money refunded() {
        return Money.ofPaise(refundedPaise);
    }

    public Money refundable() {
        return status.isRefundable() ? amount().minus(refunded()) : Money.ZERO;
    }

    public boolean isOwnedByCustomer(UUID userId) {
        return customerUserId.equals(userId);
    }

    public boolean belongsToMerchant(UUID candidateMerchantId) {
        return merchantId != null && merchantId.equals(candidateMerchantId);
    }

    private void moveTo(PaymentStatus next, Long amount, String detail) {
        if (!status.canMoveTo(next)) {
            throw new ApiException(ErrorCode.INVALID_PAYMENT_STATE,
                    "Payment cannot move from " + status + " to " + next);
        }
        PaymentStatus previous = status;
        status = next;
        record(PaymentEventType.STATUS_CHANGED, previous, next, amount, detail);
    }

    private void record(PaymentEventType type, PaymentStatus from, PaymentStatus to, Long amount, String detail) {
        events.add(new PaymentEvent(this, events.size() + 1, type, from, to, amount, truncate(detail)));
    }

    private static String truncate(String detail) {
        return detail == null || detail.length() <= 255 ? detail : detail.substring(0, 255);
    }

    public UUID getId() {
        return id;
    }

    public PaymentKind getKind() {
        return kind;
    }

    public PaymentStatus getStatus() {
        return status;
    }

    public String getCurrency() {
        return currency;
    }

    public UUID getCustomerUserId() {
        return customerUserId;
    }

    public UUID getMerchantId() {
        return merchantId;
    }

    public String getGateway() {
        return gateway;
    }

    public String getGatewayOrderId() {
        return gatewayOrderId;
    }

    public String getGatewayPaymentId() {
        return gatewayPaymentId;
    }

    public String getDescription() {
        return description;
    }

    public String getFailureCode() {
        return failureCode;
    }

    public String getFailureMessage() {
        return failureMessage;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public List<PaymentEvent> getEvents() {
        return Collections.unmodifiableList(events);
    }
}
