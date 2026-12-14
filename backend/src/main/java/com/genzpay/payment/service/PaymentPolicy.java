package com.genzpay.payment.service;

import com.genzpay.common.error.ApiException;
import com.genzpay.common.error.ErrorCode;
import com.genzpay.common.money.Money;
import org.springframework.stereotype.Component;

@Component
public class PaymentPolicy {

    private static final long BASIS_POINTS = 10_000;

    private final PaymentProperties properties;

    public PaymentPolicy(PaymentProperties properties) {
        this.properties = properties;
    }

    public Money merchantFeeFor(Money amount) {
        return Money.ofPaise(Math.multiplyExact(amount.paise(), (long) properties.merchantFeeBps()) / BASIS_POINTS);
    }

    public Money requireAllowedAmount(long amountPaise) {
        Money amount = Money.ofPaise(amountPaise);
        Money max = Money.ofPaise(properties.maxAmountPaise());
        if (!amount.isPositive() || max.isLessThan(amount)) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED,
                    "Amount must be between ₹0.01 and " + max.display());
        }
        return amount;
    }
}
