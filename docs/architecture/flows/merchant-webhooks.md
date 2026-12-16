# Merchant webhooks

A merchant adds an HTTPS endpoint in Settings › Webhooks and picks the events it wants. GenzPay then tells that server about payments, refunds and payouts as they happen, signs every request, and keeps retrying when the server is down.

## Writing the event with the money change

```mermaid
sequenceDiagram
    autonumber
    participant S as Payment, refund or payout service
    participant P as PaymentWebhooks / PayoutWebhooks
    participant O as WebhookOutbox
    participant DB as Postgres

    S->>DB: begin transaction
    S->>DB: journal and status change
    S->>P: paymentSettled, refundCreated, payoutCreated, payoutPaid
    P->>O: publish WebhookEvent (Spring event, same thread)
    O->>DB: insert webhook_events row with the JSON body
    O->>DB: one webhook_deliveries row PENDING per enabled endpoint that wants the type
    S->>DB: commit
    Note over S,DB: the money change and its deliveries commit together, or neither does
```

The listener runs with `Propagation.MANDATORY`, so an event can only be written inside the transaction that changed the money. A rollback leaves no delivery behind; `MerchantWebhooksIT` proves it.

## Sending and retrying

```mermaid
sequenceDiagram
    autonumber
    participant J as WebhookDispatcher (every 2 s)
    participant DB as Postgres
    participant M as Merchant server

    J->>DB: claim up to 20 due deliveries<br/>FOR UPDATE SKIP LOCKED, lease for 1 min
    loop each claimed delivery, outside any transaction
        J->>J: sign: t=<unix seconds>, v1=HMAC-SHA256(secret, t + "." + body)
        J->>M: POST body with GenzPay-Signature, GenzPay-Event-Id,<br/>GenzPay-Event-Type, GenzPay-Delivery-Id
        alt 2xx within 10 s
            M-->>J: 200
            J->>DB: lock row, attempt n, SUCCEEDED
        else error, timeout or non-2xx
            M-->>J: 500 or nothing
            J->>DB: lock row, attempt n, RETRYING, next try after 1 min, 5 min, 30 min, 2 h, 12 h
        end
    end
    Note over J,DB: after the 6th failed attempt the delivery is DEAD
```

- Two dispatchers never send the same delivery: the claim skips locked rows and pushes `next_attempt_at` forward as a lease, and finishing an attempt locks the row and checks its version.
- Redirects are never followed, and endpoints must be public `https` URLs (`WEBHOOKS_ALLOW_PRIVATE_URLS=true` allows `http` and local hosts for development).
- A paused endpoint's waiting deliveries become DEAD with "Endpoint is turned off" on their next turn.

## Merchant actions

```mermaid
flowchart LR
    A["Merchant admin"] --> add["Add endpoint<br/>URL + event types"]
    add --> secret["Secret whsec_… shown once"]
    A --> roll["Roll secret"] --> secret
    A --> test["Send test<br/>webhook.test event"]
    A --> pause["Pause or resume"]
    A --> retry["Send again<br/>any delivery not PENDING"]
    V["Merchant viewer"] --> read["See endpoints, deliveries,<br/>attempts and payloads"]
```

Up to five endpoints per merchant. The secret is stored so GenzPay can sign, and only its last four characters are ever shown again.
