# Wallet top-up

The customer adds money with Razorpay in test mode. The wallet is credited exactly once, whichever arrives first: the checkout confirmation or the webhook.

```mermaid
sequenceDiagram
    autonumber
    actor C as Customer
    participant W as Wallet app
    participant S as Backend
    participant R as Razorpay
    participant DB as Postgres

    C->>W: add ₹1,000
    W->>S: POST /wallet/top-ups (Idempotency-Key)
    S->>DB: payment CREATED
    S->>R: create order
    alt gateway unreachable
        S->>DB: payment FAILED
        S-->>W: 502 GATEWAY_UNAVAILABLE
    else order created
        S->>DB: payment PENDING with order id
        S-->>W: checkout details
    end
    W->>R: Razorpay checkout
    R-->>W: payment id + signature

    par checkout confirm
        W->>S: POST /wallet/top-ups/{id}/confirm
        S->>S: verify HMAC signature of order and payment id
        S->>R: capture if only authorised
        S->>DB: lock payment
        S->>DB: journal WALLET_TOP_UP, payment SUCCEEDED
    and webhook
        R->>S: POST /webhooks/razorpay payment.captured
        S->>S: verify X-Razorpay-Signature
        S->>DB: insert gateway_events by event id (duplicates stop here)
        S->>DB: lock payment by order id
        S->>DB: already SUCCEEDED by the confirm, so nothing is posted
    end
    S-->>W: wallet balance ₹1,000
```

- The journal reference `payment:<id>` is unique, so a second credit is impossible even if both paths race.
- A capture for a different amount is not credited; it is noted on the payment for review.
- `payment.failed` moves only a `PENDING` payment to `FAILED`. A later capture can still move it to `SUCCEEDED`.
- A checkout the customer closes, or one the app never returns from, leaves the payment `PENDING` with no money moved. It shows in history as a pending top-up.

## In the app

```mermaid
sequenceDiagram
    autonumber
    actor C as Customer
    participant A as AddMoneyScreen
    participant K as Idempotency keeper
    participant S as Backend
    participant R as Razorpay native SDK

    C->>A: pick ₹500 or type an amount
    A->>A: amount above zero and within ₹1,00,000
    A->>K: key for ₹500
    K-->>A: same key only if the last try for ₹500 never reached the server
    A->>S: POST /wallet/top-ups (Idempotency-Key)
    S-->>A: order id, key id, provider
    alt provider is not razorpay
        A-->>C: "Adding money isn't available on this server right now"
    else razorpay
        A->>R: RazorpayCheckout.open(order, prefill, GenzPay cyan)
        R->>C: contact details, then UPI, card or netbanking
        alt customer closes the sheet
            R-->>A: cancelled
            A-->>C: "You closed the payment window. No money was taken."
        else paid
            R-->>A: payment id, order id, signature
            A->>S: POST /wallet/top-ups/{id}/confirm (Idempotency-Key confirm-<payment id>)
            S-->>A: payment SUCCEEDED
            A->>A: refresh balance and history
            A-->>C: toast "₹500.00 added to your wallet", back to Home
        end
    end
```

The confirm key is built from Razorpay's payment id, so confirming the same checkout twice is a replay, never a second credit.

