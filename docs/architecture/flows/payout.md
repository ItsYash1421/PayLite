# Payout

```mermaid
sequenceDiagram
    autonumber
    actor A as Merchant admin
    participant D as Dashboard
    participant S as Backend
    participant DB as Postgres
    participant J as PayoutSettler job
    participant B as Bank (simulated)

    A->>D: Settlements, Withdraw to bank, ₹200
    D->>D: amount between ₹1 and the balance
    D->>S: POST /merchant/payouts (Idempotency-Key)
    S->>S: merchant ACTIVE and KYC bank account on file
    S->>DB: lock settlement row, check balance
    S->>DB: payout PROCESSING
    S->>DB: journal PAYOUT: settlement −200, payout clearing +200
    S-->>D: payout PROCESSING
    D->>D: balance drops at once, list polls every 5 s

    loop every 10 s
        J->>DB: payouts PROCESSING older than 30 s
        J->>DB: lock payout
        J->>B: transfer (simulated)
        J->>DB: journal PAYOUT_SETTLEMENT: payout clearing −200, gateway clearing −200
        J->>DB: payout PAID with UTR GPAY + date + 8 digits
    end
    D-->>A: "Paid" with the UTR
```

The admin console's "Payouts in flight" is the `PAYOUT_CLEARING` balance. Eight parallel withdrawals never overdraw an account; this is covered by `PayoutIT`.
