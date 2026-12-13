package com.genzpay.account.api;

import com.genzpay.common.money.Money;
import java.util.UUID;

public record WalletResponse(UUID accountId, long balancePaise, String balanceDisplay, String currency) {

    public static WalletResponse of(UUID accountId, Money balance) {
        return new WalletResponse(accountId, balance.paise(), balance.display(), Money.CURRENCY);
    }
}
