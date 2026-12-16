# Merchant onboarding

```mermaid
sequenceDiagram
    autonumber
    actor O as Merchant owner
    participant D as Dashboard
    participant S as Backend
    participant DB as Postgres
    actor A as Platform admin

    O->>D: sign up with business name
    D->>S: POST /auth/signup (MERCHANT)
    S->>DB: merchant PENDING_KYC + SIGNED_UP event
    D-->>O: KYC form on the home page

    O->>D: business details, PAN, GSTIN, bank account
    D->>D: check formats, uppercase PAN, IFSC and GSTIN, account numbers match
    D->>S: POST /merchant/kyc
    S->>S: validate PAN, GSTIN and IFSC patterns
    S->>DB: save KYC with only the last 4 account digits, status UNDER_REVIEW, KYC_SUBMITTED event
    D-->>O: "Your application is under review"

    A->>D: /admin review queue, oldest first
    D->>S: GET /admin/merchants/{id}
    S->>S: run automatic checks
    S-->>D: KYC, 4 checks, balance, history
    alt approve
        A->>D: Approve
        D->>S: POST /admin/merchants/{id}/approve
        S->>DB: lock merchant, status ACTIVE, handle name + 4 digits, APPROVED event
        S-->>D: genzpay://pay?pa=chaipoint4821%40genzpay&pn=...
        O->>D: QR page shows the live QR
    else reject
        A->>D: Reject with a reason
        D->>S: POST /admin/merchants/{id}/reject
        S->>DB: status REJECTED, reason, REJECTED event
        O->>D: sees the reason, fixes KYC and resubmits
    end
```

## Automatic checks shown to the admin

```mermaid
flowchart LR
    K["Submitted KYC"] --> C1{"PAN 4th letter<br/>matches business type?<br/>P, F, F, C, C"}
    K --> C2{"GSTIN characters 3 to 12<br/>equal the PAN?<br/>(only if GSTIN given)"}
    K --> C3{"Account holder equals<br/>legal name or owner name?"}
    K --> C4{"IFSC bank code<br/>is a known bank?"}
    C1 & C2 & C3 & C4 --> R["Pass or fail list<br/>on the review page"]
```

The checks advise; the admin decides.
