package com.genzpay.merchant.service;

import com.genzpay.account.service.AccountService;
import com.genzpay.common.error.ApiException;
import com.genzpay.common.error.ErrorCode;
import com.genzpay.merchant.domain.Merchant;
import com.genzpay.merchant.repository.MerchantRepository;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@Service
public class MerchantService {

    private final MerchantRepository merchantRepository;
    private final AccountService accountService;

    public MerchantService(MerchantRepository merchantRepository, AccountService accountService) {
        this.merchantRepository = merchantRepository;
        this.accountService = accountService;
    }

    @Transactional
    public Merchant register(String name) {
        Merchant merchant = merchantRepository.saveAndFlush(new Merchant(name));
        accountService.openMerchantSettlement(merchant.getId());
        return merchant;
    }

    @Transactional(readOnly = true)
    public Merchant require(UUID merchantId) {
        return merchantRepository.findById(merchantId)
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "Merchant not found"));
    }

    @Transactional(readOnly = true)
    public Merchant requireActive(UUID merchantId) {
        Merchant merchant = require(merchantId);
        if (!merchant.isActive()) {
            throw new ApiException(ErrorCode.MERCHANT_NOT_ACTIVE);
        }
        return merchant;
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public Merchant lock(UUID merchantId) {
        return merchantRepository.findByIdForUpdate(merchantId)
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "Merchant not found"));
    }
}
