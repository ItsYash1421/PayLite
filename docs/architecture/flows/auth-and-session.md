# Sign-in and session

## Dashboard sign-in

```mermaid
sequenceDiagram
    autonumber
    actor U as Merchant or admin
    participant B as Browser
    participant N as Next.js /api/session
    participant S as Backend /api/v1/auth
    U->>B: email and password
    B->>N: POST /api/session
    N->>S: POST /auth/login
    S->>S: check bcrypt hash
    S-->>N: JWT and user with role
    alt role is CUSTOMER
        N-->>B: 403, wallet accounts use the app
    else merchant or platform admin
        N->>B: Set-Cookie genzpay_session (httpOnly) and genzpay_role
        B->>B: go to / or /admin by role
    end
```

## Every later request

```mermaid
sequenceDiagram
    autonumber
    participant B as Browser
    participant P as Next.js proxy.ts
    participant S as Backend
    B->>P: GET /api/backend/merchant/payments (cookie)
    alt no session cookie
        P-->>B: redirect to /login?next=...
    else path not on the allowlist
        P-->>B: 404
    else role can't open this area
        P-->>B: redirect to that role's home
    else allowed
        P->>S: GET /api/v1/merchant/payments + Authorization: Bearer JWT
        S->>S: verify JWT, check role with @PreAuthorize
        S-->>P: JSON
        P-->>B: JSON
    end
```

## Wallet app sign-in

```mermaid
sequenceDiagram
    autonumber
    actor C as Customer
    participant A as Wallet app
    participant K as Keychain
    participant S as Backend

    A->>K: read saved token on launch
    alt token found
        A->>S: GET /auth/me (Bearer)
        alt CUSTOMER
            S-->>A: user
        else expired, invalid or not a customer
            A->>K: clear
            A-->>C: Sign in screen
        end
    else no token
        A-->>C: Sign in screen
    end
    C->>A: email and password, or create an account
    A->>S: POST /auth/login or /auth/signup type CUSTOMER (Idempotency-Key)
    alt role is not CUSTOMER
        A-->>C: "This app is for GenzPay customers. Merchants sign in on the dashboard."
    else customer
        S-->>A: JWT and user
        A->>K: save token and expiry
    end
    A->>S: GET /wallet/pin
    alt PIN not set
        A-->>C: Set PIN, then confirm it
    else PIN set
        A-->>C: Home
    end
    Note over A,S: Any later 401 clears the Keychain and the query cache and returns to Sign in
```

## Sign-up

```mermaid
sequenceDiagram
    autonumber
    actor U as New user
    participant S as Backend /auth/signup
    participant DB as Postgres
    U->>S: POST with Idempotency-Key
    alt type MERCHANT
        S->>DB: merchant PENDING_KYC, MERCHANT_ADMIN user, settlement account, SIGNED_UP event
    else type CUSTOMER
        S->>DB: CUSTOMER user and wallet account
    end
    S-->>U: 201 with JWT
```

The platform admin can't sign up. It is created once at start-up from `GENZPAY_ADMIN_EMAIL` and `GENZPAY_ADMIN_PASSWORD`.
