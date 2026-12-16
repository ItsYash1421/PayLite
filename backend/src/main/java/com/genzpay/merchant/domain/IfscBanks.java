package com.genzpay.merchant.domain;

import java.util.Map;
import java.util.Optional;

public final class IfscBanks {

    private static final Map<String, String> BANKS = Map.ofEntries(
            Map.entry("HDFC", "HDFC Bank"),
            Map.entry("ICIC", "ICICI Bank"),
            Map.entry("SBIN", "State Bank of India"),
            Map.entry("UTIB", "Axis Bank"),
            Map.entry("KKBK", "Kotak Mahindra Bank"),
            Map.entry("PUNB", "Punjab National Bank"),
            Map.entry("BARB", "Bank of Baroda"),
            Map.entry("YESB", "Yes Bank"),
            Map.entry("IDIB", "Indian Bank"),
            Map.entry("CNRB", "Canara Bank"),
            Map.entry("UBIN", "Union Bank of India"),
            Map.entry("INDB", "IndusInd Bank"),
            Map.entry("IDFB", "IDFC First Bank"),
            Map.entry("FDRL", "Federal Bank"));

    private IfscBanks() {
    }

    public static Optional<String> nameFor(String ifsc) {
        return ifsc == null || ifsc.length() < 4 ? Optional.empty() : Optional.ofNullable(BANKS.get(ifsc.substring(0, 4)));
    }
}
