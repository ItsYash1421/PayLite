# Wallet payment

A customer pays a merchant from their wallet by scanning the merchant's QR.

```mermaid
sequenceDiagram
    autonumber
    actor C as Customer
    participant W as Wallet app
    participant S as Backend
    participant DB as Postgres
    participant RD as Redis
    participant D as Merchant dashboard

    C->>W: scan QR genzpay://pay?pa=chaipoint4821@genzpay&pn=...
    W->>S: GET /merchants/chaipoint4821@genzpay
    S-->>W: merchant id and name, only if ACTIVE
    C->>W: enter ₹500 and the 4-digit PIN
    W->>S: POST /payments with pin (Idempotency-Key)
    S->>S: merchant must be ACTIVE, amount within limits
    S->>DB: lock payment_pins row, compare bcrypt hash (own transaction)
    alt no PIN set
        S-->>W: 409 PIN_NOT_SET
    else locked
        S-->>W: 423 PIN_LOCKED, try again in N minutes
    else wrong PIN
        S->>DB: failed_attempts + 1, lock for 15 min on the 5th
        S-->>W: 422 INCORRECT_PIN, N attempts left
    end
    S->>DB: payment CREATED, fee 2% rounded down
    S->>DB: lock customer wallet row
    alt balance below ₹500
        S->>DB: payment FAILED (INSUFFICIENT_FUNDS)
        S-->>W: payment FAILED
    else enough money
        S->>DB: journal WALLET_PAYMENT: wallet −500, merchant +490, fees +10
        S->>DB: payment SUCCEEDED
        S-->>W: payment SUCCEEDED
    end
    S->>RD: after commit, publish to genzpay:merchant-events
    RD->>S: every instance receives it
    S->>D: SSE "payment" event on /merchant/events
    D->>D: refresh balance, list and chart, toast "₹500.00 received"
```

A repeat of the same request with the same `Idempotency-Key` returns the first response and charges nothing. A wrong PIN creates no payment at all.

## PIN lockout

```mermaid
stateDiagram-v2
    [*] --> NoPin: customer signs up
    NoPin --> Ready: set PIN (not repeated or sequential)
    Ready --> Ready: correct PIN resets the count
    Ready --> Counting: wrong PIN
    Counting --> Counting: wrong PIN, attempts left 3, 2, 1
    Counting --> Ready: correct PIN
    Counting --> Locked: fifth wrong PIN
    Locked --> Ready: 15 minutes pass
    Ready --> Ready: change PIN with the current one
```
