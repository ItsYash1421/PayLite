# Data model

All tables come from Flyway migrations `V1` to `V13` in `backend/src/main/resources/db/migration`. Money columns are `bigint` paise.

```mermaid
erDiagram
    merchants ||--o{ users : "has staff"
    merchants ||--o| merchant_kyc : "submits"
    merchants ||--o{ merchant_events : "audit trail"
    merchants ||--o{ accounts : "owns settlement"
    merchants ||--o{ team_invites : "invites"
    merchants ||--o{ payouts : "withdraws"
    merchants ||--o{ payments : "receives"
    users ||--o{ accounts : "owns wallet"
    users ||--o| payment_pins : "spends with"
    users ||--o{ payments : "pays"
    users ||--o{ refunds : "issues"
    users ||--o{ payouts : "requests"
    users ||--o{ merchant_events : "acts"
    users ||--o{ team_invites : "sends"
    payments ||--o{ payment_events : "timeline"
    payments ||--o{ refunds : "refunded by"
    journal_entries ||--|{ postings : "contains"
    accounts ||--o{ postings : "moves"

    merchants {
        uuid id PK
        varchar name
        varchar status "PENDING_KYC to ACTIVE"
        varchar status_reason
        varchar handle UK "chaipoint4821"
        timestamptz kyc_submitted_at
        timestamptz activated_at
    }
    users {
        uuid id PK
        varchar email UK
        varchar password_hash "bcrypt"
        varchar full_name
        varchar role
        uuid merchant_id FK "null for customers and admin"
    }
    merchant_kyc {
        uuid merchant_id PK
        varchar legal_name
        varchar business_type
        varchar category
        varchar city
        varchar pan
        varchar gstin
        varchar account_holder
        varchar account_last4 "full number never stored"
        varchar ifsc
    }
    merchant_events {
        uuid id PK
        uuid merchant_id FK
        varchar type
        uuid actor_user_id FK
        varchar note
    }
    team_invites {
        uuid id PK
        uuid merchant_id FK
        varchar email
        varchar role "MERCHANT_VIEWER"
        varchar token_hash UK "SHA-256 of the link token"
        timestamptz expires_at
        timestamptz accepted_at
        timestamptz revoked_at
    }
    accounts {
        uuid id PK
        varchar type
        varchar code UK "system accounts only"
        uuid owner_user_id FK
        uuid merchant_id FK
        varchar currency "INR"
    }
    journal_entries {
        uuid id PK
        varchar type
        varchar reference UK "payment:id, refund:id, payout:id"
        varchar description
    }
    postings {
        uuid id PK
        uuid journal_id FK
        uuid account_id FK
        bigint amount_paise "debit positive, credit negative"
    }
    payments {
        uuid id PK
        varchar kind "WALLET_TOP_UP or MERCHANT_PAYMENT"
        varchar status
        bigint amount_paise
        bigint fee_paise
        bigint refunded_paise
        uuid customer_user_id FK
        uuid merchant_id FK
        varchar gateway_order_id
        varchar gateway_payment_id
        bigint version "optimistic lock"
    }
    payment_events {
        uuid id PK
        uuid payment_id FK
        int seq_no
        varchar type
        varchar from_status
        varchar to_status
    }
    refunds {
        uuid id PK
        uuid payment_id FK
        bigint amount_paise
        varchar reason
        uuid created_by_user_id FK
    }
    payouts {
        uuid id PK
        uuid merchant_id FK
        bigint amount_paise
        varchar status "PROCESSING or PAID"
        varchar account_last4
        varchar ifsc
        varchar utr UK
        uuid requested_by FK
    }
    gateway_events {
        varchar id PK "Razorpay event id, dedupes webhooks"
        varchar provider
        varchar type
        text payload
        varchar outcome
    }
    payment_pins {
        uuid user_id PK
        varchar pin_hash "bcrypt, never the PIN"
        int failed_attempts
        timestamptz locked_until
    }
    idempotency_keys {
        varchar owner PK
        varchar idempotency_key PK
        varchar request_hash
        varchar status "IN_PROGRESS or COMPLETED"
        int response_status
    }
```

## Rules the database enforces
- A journal's postings must sum to zero, checked by a deferred constraint trigger when the transaction commits. Posted rows can't be updated or deleted.
- `users`: customers and the platform admin have no `merchant_id`; merchant staff always have one.
- `merchants`: an `ACTIVE` or `SUSPENDED` merchant must have a handle and an activation time; handles are unique.
- `payouts`: amount above zero; `PAID` needs a UTR and a paid time.
- `accounts`: one settlement account per merchant, one wallet per customer, one row per system account.
