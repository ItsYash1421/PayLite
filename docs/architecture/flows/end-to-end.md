# End to end

The whole journey, from a merchant signing up to money reaching their bank.

```mermaid
flowchart TD
    A(["Merchant signs up on the dashboard"]) --> B["Status PENDING_KYC<br/>settlement account opened, balance 0"]
    B --> C["Owner submits KYC:<br/>business, PAN, GSTIN, bank"]
    C --> D["Status UNDER_REVIEW"]
    D --> E{"Platform admin reviews<br/>KYC and automatic checks"}
    E -->|"reject with reason"| F["Status REJECTED<br/>merchant sees the reason"]
    F --> C
    E -->|"approve"| G["Status ACTIVE<br/>handle chaipoint4821@genzpay<br/>QR payload generated"]
    G --> H["Merchant prints the QR,<br/>invites viewers to the team"]

    I(["Customer signs up on the wallet app"]) --> J["Adds money through Razorpay"]
    J --> K["Wallet credited by the ledger"]
    K --> L["Scans the merchant's QR"]
    H --> L
    L --> M{"Merchant active and<br/>wallet has enough?"}
    M -->|"no"| N["Payment FAILED<br/>nothing moves"]
    M -->|"yes"| O["Payment SUCCEEDED<br/>98% to merchant, 2% fee"]
    O --> P["Dashboard updates live<br/>through Redis and SSE"]
    O --> Q{"Refund needed?"}
    Q -->|"yes"| R["Merchant admin refunds,<br/>money and fee share go back"]
    Q -->|"no"| S["Merchant withdraws to bank"]
    R --> S
    S --> T["Payout PROCESSING<br/>money in payout clearing"]
    T --> U["Bank confirms: payout PAID with UTR"]

    G -.->|"admin may suspend"| V["Status SUSPENDED<br/>no payments or payouts"]
    V -.->|"reinstate"| G
```

Each step links to its detailed flow:
[onboarding](merchant-onboarding.md) · [top-up](wallet-top-up.md) · [payment](wallet-payment.md) · [refund](refund.md) · [payout](payout.md) · [team invite](team-invite.md) · [sign-in](auth-and-session.md)
