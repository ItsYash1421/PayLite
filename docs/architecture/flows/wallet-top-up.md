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
