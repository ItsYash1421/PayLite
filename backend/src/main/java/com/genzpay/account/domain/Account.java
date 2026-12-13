package com.genzpay.account.domain;

import com.genzpay.common.money.Money;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;
import org.hibernate.annotations.CreationTimestamp;

@Entity
@Table(name = "accounts")
public class Account {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private AccountType type;

    @Column(length = 60)
    private String code;

    @Column(name = "owner_user_id")
    private UUID ownerUserId;

    @Column(name = "merchant_id")
    private UUID merchantId;

    @Column(nullable = false, length = 3)
    private String currency;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected Account() {
    }

    private Account(AccountType type, UUID ownerUserId, UUID merchantId) {
        this.type = type;
        this.ownerUserId = ownerUserId;
        this.merchantId = merchantId;
        this.currency = Money.CURRENCY;
    }

    public static Account customerWallet(UUID userId) {
        return new Account(AccountType.CUSTOMER_WALLET, userId, null);
    }

    public static Account merchantSettlement(UUID merchantId) {
        return new Account(AccountType.MERCHANT_SETTLEMENT, null, merchantId);
    }

    public UUID getId() {
        return id;
    }

    public AccountType getType() {
        return type;
    }

    public String getCode() {
        return code;
    }

    public UUID getOwnerUserId() {
        return ownerUserId;
    }

    public UUID getMerchantId() {
        return merchantId;
    }

    public String getCurrency() {
        return currency;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
