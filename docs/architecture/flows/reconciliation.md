# Reconciliation

Every night at 00:30 India time GenzPay checks yesterday's records against the ledger and the payment gateway. A platform admin can also run any past day by hand from Admin › Reconciliation and mark each mismatch resolved with a note.

```mermaid
sequenceDiagram
    autonumber
    participant T as ReconciliationScheduler (00:30 IST) or admin "Run now"
    participant R as ReconciliationService
    participant DB as Postgres
    participant G as Razorpay (test mode)

    T->>R: run(day)
    R->>DB: insert run RUNNING (one running run per day)
    R->>DB: payments, refunds and payouts created that day, each with its journal
    R->>R: compare record amount with journal gross, status with journal presence
    R->>DB: journals that day: net of postings, record behind the reference
    R->>R: unbalanced journals and journals with no record
    loop settled top-ups through the active gateway
        R->>G: GET /v1/payments/{id}
        G-->>R: status and amount, or 404
    end
    R->>DB: insert mismatches, run COMPLETED with counts
    R-->>T: run with its mismatches
```

## What counts as a mismatch

| Kind | Found when |
| --- | --- |
| No ledger entry | A succeeded payment, a refund, a payout or a paid payout's settlement has no journal |
| Ledger amount differs | The journal moved a different amount than the record says |
| Ledger entry for a failed record | A failed payment still has a journal |
| Ledger entry with no record | A journal's reference points at nothing |
| Journal does not sum to zero | Postings of one journal don't net to zero |
| Refund total differs | A payment's refunded total isn't the sum of its refunds |
| Not found at the gateway | The gateway has no payment with the stored id |
| Gateway status or amount differs | The gateway didn't capture it, or captured another amount |
| Gateway could not be reached | The lookup failed, so the top-up stays unchecked |

Top-ups made through another gateway than the one running (for example seeded demo data on the simulated gateway) are counted as skipped, not as mismatches. So are top-ups the simulated gateway can no longer look up: it keeps its payments in memory, and a restart forgets them.

```mermaid
stateDiagram-v2
    [*] --> RUNNING: nightly job or admin starts a day
    RUNNING --> COMPLETED: all checks done, mismatches saved
    RUNNING --> FAILED: a check threw, error kept on the run
    COMPLETED --> [*]
    FAILED --> [*]
```

A mismatch starts open and becomes resolved once an admin writes what was found; the note and the admin stay on it. Starting a day that already has a run in progress returns `409`, and a future day returns `400`.
