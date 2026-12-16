# Spends and pay again

```mermaid
sequenceDiagram
    autonumber
    actor C as Customer
    participant W as Wallet app
    participant S as Backend
    participant DB as Postgres

    alt preset
        C->>W: Spends tab, picks 7 days, 30 days or 12 months
        W->>S: GET /spends?period=WEEK
        S->>S: buckets in Asia/Kolkata: 7 or 30 days, or 12 months
    else custom dates
        C->>W: Custom chip, picks first and last day in the calendar sheet
        W->>S: GET /spends?from=2026-11-06&to=2026-12-16
        S->>S: check both dates, to not before from, at most 366 days
        S->>S: by day up to 31 days, by week from Monday up to 92, else by month
    end
    S->>DB: merchant payments in the window, net of refunds
    S->>DB: same total for the period before, or the same number of days before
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

Both answers come from reads only; nothing is posted. Day edges are midnight in Asia/Kolkata, and the last day is counted to its end. Covered by `SpendsIT`.
