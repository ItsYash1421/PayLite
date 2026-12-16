# Spends and pay again

```mermaid
sequenceDiagram
    autonumber
    actor C as Customer
    participant W as Wallet app
    participant S as Backend
    participant DB as Postgres

    C->>W: Spends tab, picks 7 days, 30 days or 12 months
    W->>S: GET /spends?period=WEEK
    S->>S: buckets in Asia/Kolkata: 7 or 30 days, or 12 months
    S->>DB: merchant payments in the window, net of refunds
    S->>DB: same total for the period before
    S->>DB: totals by shop category and top 5 shops
    S-->>W: total, change, buckets, categories, shops
    W->>C: total counts up, bars grow, tap a bar for its day

    C->>W: opens Home
    W->>S: GET /payees?limit=8
    S->>DB: active shops this customer paid, latest first, last amount
    S-->>W: payees
    alt none yet
        W->>C: "Make your first payment" banner
    else
        W->>C: Pay again row
        C->>W: taps a shop
        W->>W: open Pay with the shop's handle filled in
    end
```

Both answers come from reads only; nothing is posted. Covered by `SpendsIT`.
