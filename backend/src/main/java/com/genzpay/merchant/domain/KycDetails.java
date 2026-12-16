package com.genzpay.merchant.domain;

public record KycDetails(
        String legalName,
        BusinessType businessType,
        BusinessCategory category,
        String city,
        String pan,
        String gstin,
        String accountHolder,
        String accountLast4,
        String ifsc) {
}
