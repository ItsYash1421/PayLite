package com.genzpay.merchant.api;

import com.genzpay.merchant.domain.Merchant;
import com.genzpay.merchant.domain.PaymentAddress;
import java.util.UUID;

public record MerchantDirectoryResponse(UUID id, String name, String handle, String paymentAddress) {

    public static MerchantDirectoryResponse from(Merchant merchant) {
        return new MerchantDirectoryResponse(merchant.getId(), merchant.getName(), merchant.getHandle(),
                PaymentAddress.of(merchant.getHandle()));
    }
}
