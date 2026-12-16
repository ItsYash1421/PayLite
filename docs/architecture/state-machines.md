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

