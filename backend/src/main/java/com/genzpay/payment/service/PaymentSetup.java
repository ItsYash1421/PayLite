package com.genzpay.payment.service;

import com.genzpay.account.domain.Account;
import com.genzpay.common.error.ApiException;
import java.util.Optional;
import java.util.UUID;

record PaymentSetup(UUID paymentId, Account wallet, Account settlement, Account fees, String merchantName,
        Optional<ApiException> refusal) {

    static PaymentSetup ready(UUID paymentId, Account wallet, Account settlement, Account fees, String merchantName) {
        return new PaymentSetup(paymentId, wallet, settlement, fees, merchantName, Optional.empty());
    }

    static PaymentSetup refused(ApiException refusal) {
        return new PaymentSetup(null, null, null, null, null, Optional.of(refusal));
    }
}
