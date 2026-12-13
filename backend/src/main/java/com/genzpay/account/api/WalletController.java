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
@RequestMapping("/api/v1/wallet")
public class WalletController {

    private final AccountService accountService;
    private final LedgerService ledgerService;

    public WalletController(AccountService accountService, LedgerService ledgerService) {
        this.accountService = accountService;
        this.ledgerService = ledgerService;
    }

    @GetMapping
    @PreAuthorize("hasRole('CUSTOMER')")
    public WalletResponse wallet(@AuthenticationPrincipal AuthenticatedUser user) {
        Account wallet = accountService.walletOf(user.userId());
        return WalletResponse.of(wallet.getId(), ledgerService.balanceOf(wallet));
    }
}
