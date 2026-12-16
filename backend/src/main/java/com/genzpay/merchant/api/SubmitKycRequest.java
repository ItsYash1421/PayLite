package com.genzpay.merchant.api;

import com.genzpay.merchant.domain.BusinessCategory;
import com.genzpay.merchant.domain.BusinessType;
import com.genzpay.merchant.domain.KycDetails;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.Locale;

public record SubmitKycRequest(
        @NotBlank @Size(max = 120) String legalName,
        @NotNull BusinessType businessType,
        @NotNull BusinessCategory category,
        @NotBlank @Size(max = 80) String city,
        @NotBlank @Pattern(regexp = PAN, message = "must be a valid PAN like ABCPM1234K") String pan,
        @Pattern(regexp = GSTIN, message = "must be a valid 15-character GSTIN") String gstin,
        @NotBlank @Size(max = 120) String accountHolder,
        @NotBlank @Pattern(regexp = "[0-9]{9,18}", message = "must be 9 to 18 digits") String accountNumber,
        @NotBlank @Pattern(regexp = IFSC, message = "must be a valid IFSC like HDFC0001234") String ifsc) {

    public static final String PAN = "[A-Z]{5}[0-9]{4}[A-Z]";
    public static final String GSTIN = "[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]";
    public static final String IFSC = "[A-Z]{4}0[A-Z0-9]{6}";

    public SubmitKycRequest {
        legalName = trimmed(legalName);
        city = trimmed(city);
        pan = upper(pan);
        gstin = upper(gstin);
        if (gstin != null && gstin.isEmpty()) {
            gstin = null;
        }
        accountHolder = trimmed(accountHolder);
        accountNumber = accountNumber == null ? null : accountNumber.replaceAll("\\s", "");
        ifsc = upper(ifsc);
    }

    public KycDetails toDetails() {
        return new KycDetails(legalName, businessType, category, city, pan, gstin, accountHolder,
                accountNumber.substring(accountNumber.length() - 4), ifsc);
    }

    private static String trimmed(String value) {
        return value == null ? null : value.trim();
    }

    private static String upper(String value) {
        return value == null ? null : value.trim().toUpperCase(Locale.ROOT);
    }
}
