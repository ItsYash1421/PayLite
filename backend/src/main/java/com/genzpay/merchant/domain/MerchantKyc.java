package com.genzpay.merchant.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;
import org.hibernate.annotations.UpdateTimestamp;

@Entity
@Table(name = "merchant_kyc")
public class MerchantKyc {

    @Id
    @Column(name = "merchant_id")
    private UUID merchantId;

    @Column(name = "legal_name", nullable = false, length = 120)
    private String legalName;

    @Enumerated(EnumType.STRING)
    @Column(name = "business_type", nullable = false, length = 30)
    private BusinessType businessType;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private BusinessCategory category;

    @Column(nullable = false, length = 80)
    private String city;

    @Column(nullable = false, length = 10)
    private String pan;

    @Column(length = 15)
    private String gstin;

    @Column(name = "account_holder", nullable = false, length = 120)
    private String accountHolder;

    @Column(name = "account_last4", nullable = false, length = 4)
    private String accountLast4;

    @Column(nullable = false, length = 11)
    private String ifsc;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected MerchantKyc() {
    }

    public MerchantKyc(UUID merchantId, KycDetails details) {
        this.merchantId = merchantId;
        replaceWith(details);
    }

    public void replaceWith(KycDetails details) {
        legalName = details.legalName();
        businessType = details.businessType();
        category = details.category();
        city = details.city();
        pan = details.pan();
        gstin = details.gstin();
        accountHolder = details.accountHolder();
        accountLast4 = details.accountLast4();
        ifsc = details.ifsc();
    }

    public KycDetails details() {
        return new KycDetails(legalName, businessType, category, city, pan, gstin, accountHolder, accountLast4, ifsc);
    }

    public UUID getMerchantId() {
        return merchantId;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
