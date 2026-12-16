# History by period and statement export

```mermaid
sequenceDiagram
    autonumber
    actor C as Customer
    participant W as Wallet app
    participant S as Backend
    participant DB as Postgres

    C->>W: History tab, picks This month, Last month, Last 3 months or This year
    W->>W: period to from and to dates (device calendar)
    W->>S: GET /payments?page=0&from=2026-12-01&to=2026-12-16
    S->>S: DayRange: both dates, to not before from, at most 366 days
    S->>DB: this customer's payments created in [from 00:00, to+1 00:00) Asia/Kolkata
    S-->>W: page of payments, grouped by day on screen

    C->>W: Statement, picks period and PDF or CSV
    W->>S: GET /wallet/statement?from&to&format=PDF (Bearer token, written to the cache folder)
    S->>DB: sum of wallet postings before from = opening balance
    S->>DB: wallet postings in range with journal type, shop name and payment id
    S->>S: running balance, money in, money out, closing balance
    alt PDF
        S->>S: XHTML template + Inter fonts to PDF (openhtmltopdf), table header repeats, Page N of M
    else CSV
        S->>S: UTF-8 with BOM, opening row, one row per entry, closing row with totals
    end
    S-->>W: attachment, Cache-Control no-store
    W->>C: iOS Quick Look (share, save to Files, print) or Android viewer
```

The statement reads the ledger only, so it matches the wallet balance to the paisa: the closing balance on the last day is the balance the Home card showed that night. A customer only ever gets their own wallet; merchants get 403. Covered by `StatementIT`.
