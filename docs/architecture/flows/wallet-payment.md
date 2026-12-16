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
    S->>DB: claim the key in one upsert (new, or stale and taken over)
    Note over S,DB: transaction 1, setup
    S->>DB: Scan & pay flag on, merchant ACTIVE, amount within limits
    S->>DB: lock payment_pins row, compare HMAC-SHA256 of salt and PIN keyed with the pepper
    alt no PIN set
        S-->>W: 409 PIN_NOT_SET
    else locked
        S-->>W: 423 PIN_LOCKED, try again in N minutes
    else wrong PIN
        S->>DB: failed_attempts + 1, lock for 15 min on the 5th, commit with nothing else
        S-->>W: 422 INCORRECT_PIN, N attempts left
    end
    S->>DB: payment CREATED, fee 2% rounded down, commit
    Note over S,DB: transaction 2, settle
    S->>DB: lock customer wallet row
    alt balance below ₹500
        S->>DB: payment FAILED (INSUFFICIENT_FUNDS)
        S-->>W: payment FAILED
    else enough money
        S->>DB: journal WALLET_PAYMENT: wallet −500, merchant +490, fees +10 (postings in one batch)
        S->>DB: payment SUCCEEDED, webhook event and reward card, commit
        S-->>W: payment SUCCEEDED
    end
    S->>RD: after commit, publish to genzpay:merchant-events
    RD->>S: every instance receives it
    S->>D: SSE "payment" event on /merchant/events
    D->>D: refresh balance, list and chart, toast "₹500.00 received"
```

A repeat of the same request with the same `Idempotency-Key` returns the first response and charges nothing. A wrong PIN creates no payment at all.

A payment is two transactions. Setup checks the flag, the merchant and the PIN, and writes the CREATED payment; a wrong PIN commits only its failed-attempt count. Settle moves the money and records the outcome, so a payment that fails after setup still leaves a FAILED row. Together with the idempotency claim and its completion this is about 30 statements, down from 52, which matters most when the database is across a network.

## In the app

```mermaid
sequenceDiagram
    autonumber
    actor C as Customer
    participant OS as iOS or Android
    participant A as Wallet app
    participant S as Backend

    alt scan
        C->>A: Scan tab, point at the shop QR
        A->>A: parse genzpay://pay?pa=...&pn=...
    else link
        C->>OS: open a genzpay://pay link
        OS->>A: deep link to the Pay screen
    else handle
        C->>A: type shopname1234@genzpay
    end
    A->>S: GET /merchants/{address}
    alt not a GenzPay QR
        A-->>C: "This isn't a GenzPay QR", scan again
    else 404
        A-->>C: "Shop not found", scan again
    else active merchant
        S-->>A: name and handle
    end
    C->>A: amount and optional note
    A->>A: Pay stays off while the amount is zero, above the balance or above ₹1,00,000
    C->>A: Pay, then 4 digits on the PIN sheet
    A->>S: POST /payments (Idempotency-Key)
    alt 422 INCORRECT_PIN
        S-->>A: attempts left
        A-->>C: shake the dots with an error buzz, "Incorrect PIN. N attempts left"
    else 423 PIN_LOCKED
        A-->>C: keypad off, "Try again in N minutes"
    else payment answered
        S-->>A: SUCCEEDED or FAILED
        A-->>C: green disc springs in, check draws, amount counts up, success buzz
        A-->>C: receipt with balance left, or a red cross with the reason and "Add money"
        opt Share receipt
            C->>A: tap Share receipt
            A-->>C: system share sheet with amount, shop, time and transaction ID
        end
    end
```

The idempotency key is kept only while the same payment is retried after a network failure. After any answer from the server, a wrong PIN included, the next try gets a fresh key, so a corrected PIN is a new request rather than a replay of the refused one.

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

## How the PIN is stored

The PIN is stored as `hmac-sha256$salt$mac`: a random 16-byte salt per PIN and an HMAC-SHA256 of the salt and PIN, keyed with `PIN_PEPPER`. The pepper lives in the server's environment, never in the database. A 4-digit PIN has only 10,000 values, so a slow hash such as BCrypt would not stop someone holding a stolen database from trying them all. A keyed hash does, because without the pepper the hashes are useless, and online guessing is stopped by the lockout above. The check takes microseconds instead of about 70 ms of CPU, which is what capped the first load test.

PINs saved before this change are BCrypt hashes (`$2...`). They still work, and the first correct PIN replaces the hash with the new form.

```mermaid
flowchart LR
    pin["PIN entered"] --> kind{"stored hash"}
    kind -- "hmac-sha256$..." --> mac["HMAC-SHA256(pepper, salt + PIN),<br/>constant-time compare"]
    kind -- "$2... (older)" --> bcrypt["BCrypt check"]
    bcrypt -- right --> upgrade["save new hmac-sha256 hash,<br/>reset attempts"]
    mac -- right --> ok["reset attempts"]
    mac -- wrong --> fail["attempts - 1, lock on the fifth"]
    bcrypt -- wrong --> fail
```
