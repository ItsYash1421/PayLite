package com.genzpay.account.service;

import com.genzpay.account.domain.Account;
import com.genzpay.account.domain.AccountType;
import com.genzpay.account.domain.Merchant;
import com.genzpay.account.repository.AccountRepository;
import com.genzpay.account.repository.MerchantRepository;
import com.genzpay.common.error.ApiException;
import com.genzpay.common.error.ErrorCode;
import java.util.Collection;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AccountService {

    private final AccountRepository accountRepository;
    private final MerchantRepository merchantRepository;

    public AccountService(AccountRepository accountRepository, MerchantRepository merchantRepository) {
        this.accountRepository = accountRepository;
        this.merchantRepository = merchantRepository;
    }

    @Transactional
    public Account openCustomerWallet(UUID userId) {
        return accountRepository.save(Account.customerWallet(userId));
    }

    @Transactional
    public Merchant onboardMerchant(String name) {
        Merchant merchant = merchantRepository.save(new Merchant(name));
        accountRepository.save(Account.merchantSettlement(merchant.getId()));
        return merchant;
    }

    @Transactional(readOnly = true)
    public Merchant requireMerchant(UUID merchantId) {
        return merchantRepository.findById(merchantId)
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "Merchant not found"));
    }

    @Transactional(readOnly = true)
    public Account walletOf(UUID userId) {
        return accountRepository.findByOwnerUserIdAndType(userId, AccountType.CUSTOMER_WALLET)
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "Wallet not found"));
    }

    @Transactional(readOnly = true)
    public Account settlementOf(UUID merchantId) {
        return accountRepository.findByMerchantIdAndType(merchantId, AccountType.MERCHANT_SETTLEMENT)
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "Settlement account not found"));
    }

    @Transactional(readOnly = true)
    public Account systemAccount(AccountType type) {
        if (!type.isSystem()) {
            throw new IllegalArgumentException(type + " is not a system account type");
        }
        return accountRepository.findByCode(type.name())
                .orElseThrow(() -> new IllegalStateException("System account " + type + " is missing"));
    }

    @Transactional(readOnly = true)
    public List<Account> findAll(Collection<UUID> ids) {
        return accountRepository.findAllById(ids);
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public Account lockForUpdate(UUID accountId) {
        return accountRepository.findByIdForUpdate(accountId)
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "Account not found"));
    }
}
