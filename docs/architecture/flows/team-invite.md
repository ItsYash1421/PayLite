# Team invite

```mermaid
sequenceDiagram
    autonumber
    actor A as Merchant admin
    participant D as Dashboard
    participant S as Backend
    participant DB as Postgres
    actor V as Invitee

    A->>D: Team, Invite member, email
    D->>S: POST /merchant/team/invites
    S->>S: email must not have an account
    S->>DB: revoke older pending invites to that email
    S->>S: 32 random bytes as a base64url token
    S->>DB: store SHA-256 of the token, expires in 7 days
    S-->>D: invite + token (shown once)
    D-->>A: link /invite/{token} with Copy link
    A-->>V: shares the link

    V->>D: opens /invite/{token}
    D->>S: GET /auth/invites/{token}
    S->>DB: find by hash, must be PENDING and unexpired
    S-->>D: business name, email, role
    V->>D: name and password, Join team
    D->>S: POST /auth/invites/{token}/accept
    S->>DB: lock invite, create MERCHANT_VIEWER user, mark ACCEPTED
    S-->>D: JWT
    D-->>V: signed in to the merchant's dashboard as a viewer
```

A used, revoked or expired link returns `404`, and the page says the link doesn't work.
