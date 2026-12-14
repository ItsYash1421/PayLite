package com.genzpay.account.api;

import com.genzpay.account.domain.Account;
import com.genzpay.account.domain.AccountType;
import com.genzpay.common.money.Money;
import java.util.UUID;

public record BalanceResponse(UUID accountId, AccountType accountType, long balancePaise, String balanceDisplay,
        String currency) {

    public static BalanceResponse of(Account account, Money balance) {
        return new BalanceResponse(account.getId(), account.getType(), balance.paise(), balance.display(),
                Money.CURRENCY);
    }
}
