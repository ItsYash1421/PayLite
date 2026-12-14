package com.genzpay.account.api;

import com.genzpay.account.domain.Account;
import com.genzpay.account.service.AccountService;
import com.genzpay.common.security.AuthenticatedUser;
import com.genzpay.ledger.service.LedgerService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/merchant")
@PreAuthorize("hasAnyRole('MERCHANT_ADMIN', 'MERCHANT_VIEWER')")
public class MerchantAccountController {

    private final AccountService accountService;
    private final LedgerService ledgerService;

    public MerchantAccountController(AccountService accountService, LedgerService ledgerService) {
        this.accountService = accountService;
        this.ledgerService = ledgerService;
    }

    @GetMapping("/balance")
    public BalanceResponse balance(@AuthenticationPrincipal AuthenticatedUser user) {
        Account settlement = accountService.settlementOf(user.merchantId());
        return BalanceResponse.of(settlement, ledgerService.balanceOf(settlement));
    }
}
