package com.genzpay.reward.service;

import com.genzpay.account.domain.Account;
import com.genzpay.account.domain.AccountType;
import com.genzpay.account.service.AccountService;
import com.genzpay.appconfig.domain.FeatureFlagKey;
import com.genzpay.appconfig.service.FeatureFlagService;
import com.genzpay.common.error.ApiException;
import com.genzpay.common.error.ErrorCode;
import com.genzpay.common.money.Money;
import com.genzpay.common.pagination.PageRequests;
import com.genzpay.common.pagination.PageResponse;
import com.genzpay.ledger.domain.JournalDraft;
import com.genzpay.ledger.domain.JournalType;
import com.genzpay.ledger.service.LedgerService;
import com.genzpay.reward.api.RedeemCoinsResponse;
import com.genzpay.reward.api.RewardCardResponse;
import com.genzpay.reward.api.RewardSummaryResponse;
import com.genzpay.reward.domain.CoinRedemption;
import com.genzpay.reward.domain.RewardCard;
import com.genzpay.reward.domain.RewardCardStatus;
import com.genzpay.reward.repository.CoinRedemptionRepository;
import com.genzpay.reward.repository.RewardCardRepository;
import java.time.Clock;
import java.time.Instant;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class RewardService {

    private final RewardCardRepository cards;
    private final CoinRedemptionRepository redemptions;
    private final RewardCardReader reader;
    private final RewardPolicy policy;
    private final AccountService accountService;
    private final LedgerService ledgerService;
    private final FeatureFlagService flags;
    private final Clock clock;

    public RewardService(RewardCardRepository cards, CoinRedemptionRepository redemptions, RewardCardReader reader,
            RewardPolicy policy, AccountService accountService, LedgerService ledgerService,
            FeatureFlagService flags, Clock clock) {
        this.cards = cards;
        this.redemptions = redemptions;
        this.reader = reader;
        this.policy = policy;
        this.accountService = accountService;
        this.ledgerService = ledgerService;
        this.flags = flags;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public RewardSummaryResponse summary(UUID userId) {
        flags.require(FeatureFlagKey.REWARDS);
        long coins = coinBalance(userId);
        Money value = policy.valueOf(coins);
        return new RewardSummaryResponse(coins, value.paise(), value.display(),
                cards.countByUserIdAndStatus(userId, RewardCardStatus.LOCKED), policy.coinValuePaise(),
                policy.minRedeemCoins());
    }

    @Transactional(readOnly = true)
    public PageResponse<RewardCardResponse> cards(UUID userId, int page, int size) {
        flags.require(FeatureFlagKey.REWARDS);
        int safeSize = Math.min(Math.max(size, 1), PageRequests.MAX_SIZE);
        return reader.page(userId, Math.max(page, 0), safeSize);
    }

    @Transactional
    public RewardCardResponse reveal(UUID userId, UUID cardId) {
        flags.require(FeatureFlagKey.REWARDS);
        RewardCard card = cards.findOwnedForUpdate(cardId, userId)
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "Reward card not found"));
        if (card.getStatus() == RewardCardStatus.VOID) {
            throw new ApiException(ErrorCode.INVALID_REWARD_STATE, "This reward card was cancelled after a refund");
        }
        card.reveal(Instant.now(clock));
        cards.saveAndFlush(card);
        return reader.one(userId, cardId);
    }

    @Transactional
    public RedeemCoinsResponse redeem(UUID userId, int coins) {
        flags.require(FeatureFlagKey.REWARDS);
        if (coins < policy.minRedeemCoins()) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED,
                    "Redeem at least " + policy.minRedeemCoins() + " coins at a time");
        }
        Account wallet = accountService.lockForUpdate(accountService.walletOf(userId).getId());
        long balance = coinBalance(userId);
        if (coins > balance) {
            throw new ApiException(ErrorCode.NOT_ENOUGH_COINS, "You have " + balance + " coins");
        }
        Money amount = policy.valueOf(coins);
        CoinRedemption redemption = redemptions.saveAndFlush(
                CoinRedemption.of(userId, coins, amount, Instant.now(clock)));
        Account rewards = accountService.systemAccount(AccountType.REWARDS);
        ledgerService.post(JournalDraft.builder(JournalType.REWARD_REDEMPTION, "coins:" + redemption.getId())
                .description("Coins redeemed to wallet")
                .debit(rewards.getId(), amount)
                .credit(wallet.getId(), amount)
                .build());
        return new RedeemCoinsResponse(redemption.getId(), coins, amount.paise(), amount.display(),
                balance - coins);
    }

    private long coinBalance(UUID userId) {
        return cards.sumRevealedCoins(userId) - redemptions.sumRedeemedCoins(userId);
    }
}
