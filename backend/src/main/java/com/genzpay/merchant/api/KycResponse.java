package com.genzpay.merchant.api;

import com.genzpay.merchant.domain.BusinessCategory;
import com.genzpay.merchant.domain.BusinessType;
import com.genzpay.merchant.domain.IfscBanks;
import com.genzpay.merchant.domain.KycDetails;
import com.genzpay.merchant.domain.MerchantKyc;
import java.time.Instant;

public record KycResponse(
        String legalName,
        BusinessType businessType,
        BusinessCategory category,
        String city,
        String pan,
        String gstin,
        String accountHolder,
        String accountLast4,
        String ifsc,
        String bankName,
        Instant updatedAt) {

    public static KycResponse from(MerchantKyc kyc) {
        KycDetails details = kyc.details();
        return new KycResponse(details.legalName(), details.businessType(), details.category(), details.city(),
                details.pan(), details.gstin(), details.accountHolder(), details.accountLast4(), details.ifsc(),
                IfscBanks.nameFor(details.ifsc()).orElse(null), kyc.getUpdatedAt());
    }
}
