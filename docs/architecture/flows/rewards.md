# Rewards: win, reveal, redeem

```mermaid
sequenceDiagram
    autonumber
    actor C as Customer
    participant W as Wallet app
    participant S as Backend
    participant DB as Postgres

    C->>W: pays a shop ₹10 or more
    W->>S: POST /wallet/payments
    S->>DB: payment journal, status SUCCEEDED
    S->>DB: if REWARDS is on: reward card LOCKED,<br/>coins = 5 to 25 + 1 per ₹50, at most 100
    S-->>W: payment with rewardCardId
    W->>C: "You won a reward card", Reveal now

    C->>W: taps the locked card
    W->>S: POST /rewards/cards/{id}/reveal
    S->>DB: lock card, LOCKED to REVEALED (again returns the same card)
    S-->>W: card with coins
    W->>C: card flips, coins count up, haptic

    C->>W: Redeem (100 coins or more)
    W->>S: POST /rewards/redeem {coins} (Idempotency-Key)
    S->>DB: lock the customer's wallet row
    S->>DB: coin balance = revealed coins − redeemed coins
    alt not enough coins
        S-->>W: 422 NOT_ENOUGH_COINS
    else enough
        S->>DB: coin_redemptions row
        S->>DB: journal REWARD_REDEMPTION coins:id: REWARDS +amount, wallet −amount
        S-->>W: coins left, rupees added
        W->>C: wallet balance and coins refresh
    end
```

A full refund before the reveal voids the card. Six parallel redemptions with coins for only two let exactly two through; this is covered by `RewardsIT`.
