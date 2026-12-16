# Data model

All tables come from Flyway migrations `V1` to `V21` in `backend/src/main/resources/db/migration`. Money columns are `bigint` paise.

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
    users ||--o{ reward_cards : "wins"
    payments ||--o| reward_cards : "earns"
    users ||--o{ coin_redemptions : "redeems"
    coin_redemptions ||--|| journal_entries : "posts coins:id"
    users ||--o{ feature_flags : "last changed"
    users ||--o{ banners : "publishes"
    users ||--o{ banner_images : "uploads"
    banner_images ||--o{ banners : "pictured in"
    users ||--o{ banner_slots : "last changed"
    merchants ||--o{ webhook_endpoints : "sends events to"
    merchants ||--o{ webhook_events : "raises"
    webhook_events ||--o{ webhook_deliveries : "fanned out as"
    webhook_endpoints ||--o{ webhook_deliveries : "receives"
    webhook_deliveries ||--o{ webhook_attempts : "tried"
    reconciliation_runs ||--o{ reconciliation_mismatches : "finds"
    users ||--o{ reconciliation_runs : "starts by hand"
    users ||--o{ reconciliation_mismatches : "resolves"
    app_releases ||--|{ app_release_files : "lists"
    app_update_blobs ||--o{ app_release_files : "content of"
    users ||--o{ app_releases : "publishes"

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
        varchar pin_hash "HMAC-SHA256 with salt and pepper, never the PIN"
        int failed_attempts
        timestamptz locked_until
    }
    feature_flags {
        varchar key PK "SCAN_PAY, ADD_MONEY, PAY_AGAIN, REWARDS, SPENDS, HOME_BANNERS, HOME_HERO"
        boolean enabled
        varchar description
        uuid updated_by_user_id FK
    }
    banners {
        uuid id PK
        varchar title "60 chars max"
        varchar body "120 chars max"
        varchar art "COINS, SCAN, WALLET, SHIELD, GIFT, CHART, RECEIPT"
        varchar tone "NAVY, CYAN, GREEN, AMBER"
        varchar cta_label
        varchar cta_target "ADD_MONEY, SCAN, REWARDS, SPENDS, HISTORY, WALLET_PIN"
        varchar image_url "https only"
        uuid image_id FK "uploaded creative"
        varchar placement "HERO cover or STRIP"
        varchar audience "EVERYONE, NO_PAYMENTS, HAS_PAYMENTS, HAS_COINS"
        int priority
        boolean active
        timestamptz starts_at
        timestamptz ends_at
    }
    banner_images {
        uuid id PK
        varchar name UK "80 chars max"
        varchar content_type "image/png or image/jpeg"
        int width "1 to 4096"
        int height "1 to 4096"
        int size_bytes "1 MB max"
        varchar sha256 UK "same bytes are stored once"
        bytea bytes
        uuid created_by_user_id FK
    }
    banner_slots {
        varchar placement PK "HERO or STRIP"
        varchar layout "CAROUSEL or SINGLE"
        int auto_advance_seconds "0 to 30, 0 is swipe only"
        int max_banners "1 to 10"
        timestamptz updated_at
        uuid updated_by_user_id FK
    }
    reward_cards {
        uuid id PK
        uuid user_id FK
        uuid payment_id FK,UK "one card per payment"
        int coins
        varchar status "LOCKED, REVEALED, VOID"
        timestamptz revealed_at
        timestamptz voided_at
        bigint version
    }
    coin_redemptions {
        uuid id PK
        uuid user_id FK
        int coins
        bigint amount_paise
    }
    webhook_endpoints {
        uuid id PK
        uuid merchant_id FK
        varchar url "https, public host"
        varchar secret "whsec_ + 32 random bytes"
        text_array event_types "at least one"
        boolean enabled
    }
    webhook_events {
        uuid id PK
        uuid merchant_id FK
        varchar type "payment.succeeded, refund.created, ..."
        text payload "JSON body sent as is"
    }
    webhook_deliveries {
        uuid id PK
        uuid event_id FK
        uuid endpoint_id FK
        varchar status "PENDING, RETRYING, SUCCEEDED, DEAD"
        int attempts
        timestamptz next_attempt_at "due time, also the claim lease"
        int last_status_code
        varchar last_error
        timestamptz delivered_at
        bigint version
    }
    webhook_attempts {
        uuid id PK
        uuid delivery_id FK
        int attempt
        int status_code
        varchar error
        int duration_ms
        varchar response_body "first 1,000 characters"
    }
    reconciliation_runs {
        uuid id PK
        date day "India time"
        varchar status "RUNNING, COMPLETED, FAILED"
        varchar trigger_source "SCHEDULED or MANUAL"
        uuid started_by FK
        int payments_checked
        int gateway_checked
        int gateway_skipped
        int mismatch_count
    }
    reconciliation_mismatches {
        uuid id PK
        uuid run_id FK
        varchar kind "MISSING_JOURNAL, AMOUNT_MISMATCH, ..."
        varchar reference "payment:id, refund:id, ..."
        bigint expected_paise
        bigint actual_paise
        timestamptz resolved_at
        uuid resolved_by FK
        varchar resolution_note
    }
    app_releases {
        uuid id PK
        varchar platform "IOS or ANDROID"
        varchar runtime_version "native app version"
        int label "null while DRAFT"
        varchar status "DRAFT, ACTIVE, ROLLED_BACK"
        varchar message
        boolean mandatory
        varchar entry_path
        bigint total_bytes
        uuid created_by_user_id FK
    }
    app_release_files {
        uuid release_id PK
        varchar path PK
        varchar sha256
        int size_bytes
    }
    app_update_blobs {
        varchar sha256 PK
        int size_bytes
        bytea bytes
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
- `accounts`: one settlement account per merchant, one wallet per customer, one row per system account (now including `REWARDS`).
- `reward_cards`: one card per payment; coins above zero; `REVEALED` needs `revealed_at`, `VOID` needs `voided_at`.
- `banners`: title and body length caps, `https` images only, `ends_at` after `starts_at`, known art, tone, target, audience and placement values; a `HERO` banner must point at an uploaded image.
- `banner_images`: PNG or JPEG only, at most 1 MB and 4096 px a side, unique name and unique SHA-256.
- `banner_slots`: one row per placement, a known layout, auto-advance between 0 and 30 seconds, between 1 and 10 banners.
- A customer's coin balance is derived, never stored: revealed card coins minus redeemed coins.
- `webhook_endpoints`: at least one event type; a merchant may have five (checked by the service).
- `webhook_deliveries`: one delivery per event and endpoint; a known status; a partial index on due `PENDING` and `RETRYING` rows keeps the dispatcher's claim cheap.
- `webhook_attempts`: one row per attempt number of a delivery.
- `reconciliation_runs`: only one `RUNNING` run per day (partial unique index).
- `app_releases`: a label exactly when not `DRAFT`, unique per platform and app version; known platform and status.
- `app_update_blobs`: keyed by SHA-256, which the service recomputes on upload; at most 16 MB a file.
