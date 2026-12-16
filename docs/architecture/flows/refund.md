# Refund

```mermaid
sequenceDiagram
    autonumber
    actor A as Merchant admin
    participant D as Dashboard
    participant S as Backend
    participant DB as Postgres

    A->>D: payment detail, Refund, enter amount
    D->>D: parse rupees to paise without floats, two-step confirm
    D->>S: POST /merchant/payments/{id}/refunds (same key on retry)
    S->>DB: lock payment
    alt not SUCCEEDED or PARTIALLY_REFUNDED
        S-->>D: 409 INVALID_PAYMENT_STATE
    else more than what is left
        S-->>D: 422 REFUND_EXCEEDS_PAYMENT
    else allowed
        S->>S: fee share = fee × refund ÷ amount, rounded down<br/>last refund returns all remaining fee
        S->>DB: lock merchant settlement row
        S->>DB: journal REFUND: settlement −(refund − fee share), fees −fee share, wallet +refund
        S->>DB: status PARTIALLY_REFUNDED or REFUNDED, timeline event
        S-->>D: refund
    end
```

Ten parallel ₹30 refunds on a ₹100 payment let exactly three through; this is covered by `RefundIT`.
