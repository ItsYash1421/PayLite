package com.genzpay.merchant.service;

import com.genzpay.merchant.api.KycCheckResponse;
import com.genzpay.merchant.domain.IfscBanks;
import com.genzpay.merchant.domain.KycDetails;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import org.springframework.stereotype.Component;

@Component
public class KycChecks {

    public List<KycCheckResponse> run(KycDetails kyc, String ownerName) {
        List<KycCheckResponse> checks = new ArrayList<>();
        checks.add(new KycCheckResponse("PAN type matches business type", kyc.businessType().matchesPan(kyc.pan())));
        if (kyc.gstin() != null) {
            checks.add(new KycCheckResponse("GSTIN contains the PAN", kyc.gstin().substring(2, 12).equals(kyc.pan())));
        }
        String holder = comparable(kyc.accountHolder());
        checks.add(new KycCheckResponse("Bank account holder matches business or owner",
                holder.equals(comparable(kyc.legalName())) || holder.equals(comparable(ownerName))));
        checks.add(new KycCheckResponse("IFSC belongs to a known bank", IfscBanks.nameFor(kyc.ifsc()).isPresent()));
        return checks;
    }

    private static String comparable(String value) {
        return value == null ? "" : value.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]", "");
    }
}
