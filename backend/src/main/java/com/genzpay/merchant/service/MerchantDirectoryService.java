package com.genzpay.merchant.service;

import com.genzpay.common.error.ApiException;
import com.genzpay.common.error.ErrorCode;
import com.genzpay.merchant.api.MerchantDirectoryResponse;
import com.genzpay.merchant.domain.Merchant;
import com.genzpay.merchant.domain.PaymentAddress;
import com.genzpay.merchant.repository.MerchantRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class MerchantDirectoryService {

    private final MerchantRepository merchantRepository;

    public MerchantDirectoryService(MerchantRepository merchantRepository) {
        this.merchantRepository = merchantRepository;
    }

    @Transactional(readOnly = true)
    public MerchantDirectoryResponse find(String paymentAddress) {
        return merchantRepository.findByHandle(PaymentAddress.handleFrom(paymentAddress))
                .filter(Merchant::isActive)
                .map(MerchantDirectoryResponse::from)
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "No active merchant has this payment address"));
    }
}
