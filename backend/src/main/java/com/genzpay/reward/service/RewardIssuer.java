package com.genzpay.reward.service;

import com.genzpay.appconfig.domain.FeatureFlagKey;
import com.genzpay.appconfig.service.FeatureFlagService;
import com.genzpay.common.money.Money;
import com.genzpay.reward.domain.RewardCard;
import com.genzpay.reward.repository.RewardCardRepository;
import java.time.Clock;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@Service
public class RewardIssuer {

    private final RewardCardRepository cards;
    private final RewardPolicy policy;
    private final FeatureFlagService flags;
    private final Clock clock;

    public RewardIssuer(RewardCardRepository cards, RewardPolicy policy, FeatureFlagService flags, Clock clock) {
        this.cards = cards;
        this.policy = policy;
        this.flags = flags;
        this.clock = clock;
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public Optional<UUID> issueForPayment(UUID customerUserId, UUID paymentId, Money amount) {
        if (!flags.isEnabled(FeatureFlagKey.REWARDS) || !policy.earnsCard(amount)
                || cards.existsByPaymentId(paymentId)) {
            return Optional.empty();
        }
        RewardCard card = RewardCard.locked(customerUserId, paymentId, policy.coinsFor(paymentId, amount),
                Instant.now(clock));
        return Optional.of(cards.save(card).getId());
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public void voidForRefundedPayment(UUID paymentId) {
        cards.findByPaymentId(paymentId).ifPresent(card -> card.voidIfLocked(Instant.now(clock)));
    }
}
