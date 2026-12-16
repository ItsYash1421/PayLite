# State machines

Each status lives in an enum with a table of allowed moves (`canMoveTo`). Any other move is refused with `409` and changes nothing.

## Payment

```mermaid
stateDiagram-v2
    [*] --> CREATED
    CREATED --> PENDING: gateway order created (top-up)
    CREATED --> SUCCEEDED: wallet had the money (payment)
    CREATED --> FAILED: low balance, or gateway unreachable
    PENDING --> SUCCEEDED: checkout confirmed or payment.captured webhook
    PENDING --> FAILED: payment.failed webhook
    FAILED --> SUCCEEDED: late capture from the gateway
    SUCCEEDED --> PARTIALLY_REFUNDED: refund less than the rest
    SUCCEEDED --> REFUNDED: refund of everything left
    PARTIALLY_REFUNDED --> PARTIALLY_REFUNDED: another partial refund
    PARTIALLY_REFUNDED --> REFUNDED: refund of everything left
    REFUNDED --> [*]
```

Every move appends a `payment_events` row, which the dashboard shows as the payment timeline.

## Merchant

```mermaid
stateDiagram-v2
    [*] --> PENDING_KYC: merchant signs up
    PENDING_KYC --> UNDER_REVIEW: owner submits KYC
    UNDER_REVIEW --> ACTIVE: admin approves, handle assigned
    UNDER_REVIEW --> REJECTED: admin rejects with a reason
    REJECTED --> UNDER_REVIEW: owner fixes KYC and resubmits
    ACTIVE --> SUSPENDED: admin suspends with a reason
    SUSPENDED --> ACTIVE: admin reinstates, same handle
```

Only `ACTIVE` merchants can be paid or withdraw. Every move appends a `merchant_events` row with who did it and why.

## Payout

```mermaid
stateDiagram-v2
    [*] --> PROCESSING: merchant withdraws, money leaves the balance
    PROCESSING --> PAID: bank confirms, UTR assigned
    PAID --> [*]
```

## Team invite

```mermaid
stateDiagram-v2
    [*] --> PENDING: admin creates the link
    PENDING --> ACCEPTED: invitee sets name and password
    PENDING --> REVOKED: admin revokes, or a new invite to the same email replaces it
    PENDING --> EXPIRED: 7 days pass
    ACCEPTED --> [*]
    REVOKED --> [*]
    EXPIRED --> [*]
```

## Reward card

```mermaid
stateDiagram-v2
    [*] --> LOCKED: wallet payment of ₹10 or more settles, coins drawn but hidden
    LOCKED --> REVEALED: customer taps the card, coins count towards the balance
    LOCKED --> VOID: payment fully refunded before the reveal
    REVEALED --> REVEALED: reveal again returns the same card
    REVEALED --> [*]
    VOID --> [*]
```

A card is issued in the same transaction that settles the payment, and only while the `REWARDS` flag is on. A revealed card stays revealed even after a refund: the coins were already shown to the customer.


## Webhook delivery

```mermaid
stateDiagram-v2
    [*] --> PENDING: event committed with the money change
    PENDING --> SUCCEEDED: endpoint answers 2xx
    PENDING --> RETRYING: error, timeout or non-2xx
    RETRYING --> SUCCEEDED: a later attempt answers 2xx
    RETRYING --> RETRYING: fails again, next try after 1 min, 5 min, 30 min, 2 h, 12 h
    PENDING --> DEAD: endpoint paused
    RETRYING --> DEAD: 6th attempt fails, or endpoint paused
    RETRYING --> PENDING: merchant sends it again
    SUCCEEDED --> PENDING: merchant sends it again
    DEAD --> PENDING: merchant sends it again
    SUCCEEDED --> [*]
    DEAD --> [*]
```

`DeliveryStatus` holds these transitions, and `WebhookDelivery` refuses any other with `INVALID_DELIVERY_STATE`. Every attempt is kept in `webhook_attempts` with its status code, error, duration and the first 1,000 characters of the answer.

## Reconciliation run

```mermaid
stateDiagram-v2
    [*] --> RUNNING: nightly at 00:30 IST, or an admin runs a day
    RUNNING --> COMPLETED: checks done, mismatches saved
    RUNNING --> FAILED: a check threw
    COMPLETED --> [*]
    FAILED --> [*]
```

## App release

```mermaid
stateDiagram-v2
    [*] --> DRAFT: admin sends the manifest
    DRAFT --> DRAFT: missing files uploaded by sha256
    DRAFT --> ACTIVE: publish, every file stored, next label given
    ACTIVE --> ROLLED_BACK: admin rolls it back
    ROLLED_BACK --> [*]
```

The newest `ACTIVE` release for a platform and app version is the one phones get.

## App update on the phone

```mermaid
stateDiagram-v2
    [*] --> BuiltIn
    BuiltIn --> Pending: release downloaded and verified
    Pending --> Trying: next launch loads it, pendingAttempts = 1
    Trying --> Current: first screen rendered
    Trying --> Failed: crashed, the next launch drops it
    Failed --> Current: previous release, if any
    Failed --> BuiltIn: no previous release
    Current --> Pending: a newer release downloaded
    Current --> BuiltIn: server has no live release, or a new store build
```
