# History by period and statement export

```mermaid
sequenceDiagram
    autonumber
    actor C as Customer
    participant W as Wallet app
    participant S as Backend
    participant DB as Postgres

    C->>W: History tab, picks All time, This month, Last month, Last 3 months or This year
    opt Custom chip
        W->>C: Pick dates sheet: month calendar, future days off, at most 2 years back
        C->>W: taps the first day, then the last day (same day twice for one day)
        W->>W: cap at 366 days, Show stays off until both ends are set
    end
    W->>W: choice to from and to dates (device calendar), chip shows 3 Dec – 10 Dec
    W->>S: GET /payments?page=0&from=2026-12-01&to=2026-12-16
    S->>S: DayRange: both dates, to not before from, at most 366 days
    S->>DB: this customer's payments created in [from 00:00, to+1 00:00) Asia/Kolkata
    S-->>W: page of payments, grouped by day on screen
    W->>C: range line with entry count, old list dimmed until the new one lands, empty state for a quiet range

    C->>W: Statement, opens with History's period (All time becomes This month)
    opt Custom chip
        W->>C: Statement dates step, same calendar, Back keeps the old period
    end
    C->>W: picks PDF or CSV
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

Custom dates use the same rule as every period: a day is an Indian calendar day, from 00:00:00 IST to just before the next midnight. `StatementIT.customDatesFollowIndianDaysToTheSecond` puts a top-up at 00:00 IST on the first day, a payment at 23:59:59 IST on the last day and one at 00:00 IST the day after, and checks that only the first two land in the statement and in History. The calendar logic (`wallet-app/src/lib/calendar.ts`) is plain functions with Jest tests: the 6-week grid, leap years, picking order, the 366-day cap and the labels.
