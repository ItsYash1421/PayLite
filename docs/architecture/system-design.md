# System design

## Context

```mermaid
flowchart LR
    customer(["Customer"])
    merchant(["Merchant admin or viewer"])
    admin(["Platform admin"])

    subgraph genzpay["GenzPay"]
        wallet["Wallet app<br/>Expo React Native<br/>(step 5)"]
        dashboard["Dashboard and admin console<br/>Next.js"]
        backend["Payments service<br/>Spring Boot"]
    end

    razorpay["Razorpay<br/>test mode"]
    bank["Bank<br/>(simulated)"]

    customer --> wallet
    merchant --> dashboard
    admin --> dashboard
    wallet -->|"REST + JWT"| backend
    dashboard -->|"REST + JWT, SSE"| backend
    backend -->|"orders, capture"| razorpay
    razorpay -->|"webhooks"| backend
    backend -->|"payouts"| bank

    classDef planned stroke-dasharray: 5 5
    class wallet planned
```

## Containers

```mermaid
flowchart TB
    subgraph browser["Browser"]
        ui["React screens<br/>TanStack Query"]
    end

    subgraph next["Next.js server (dashboard)"]
        proxy["proxy.ts<br/>auth redirects, role routing,<br/>path allowlist"]
        session["/api/session<br/>login, logout, signup, invite accept"]
        live["/api/live<br/>SSE pass-through"]
    end

    subgraph spring["Spring Boot (backend)"]
        filters["Security filter: JWT<br/>Idempotency filter"]
        modules["Feature modules<br/>auth · account · ledger · payment ·<br/>merchant · payout · admin · webhook"]
        hub["MerchantEventHub<br/>SSE emitters per merchant"]
        settler["PayoutSettler<br/>scheduled job"]
    end

    subgraph data["Data stores"]
        pg[("PostgreSQL 16<br/>ledger, payments, merchants,<br/>idempotency keys")]
        redis[("Redis 7<br/>pub/sub channel<br/>genzpay:merchant-events")]
    end

    subgraph external["External"]
        rzp["Razorpay test mode"]
    end

    ui -->|"/api/backend/** with session cookie"| proxy
    ui --> session
    ui -->|"EventSource-style fetch"| live
    proxy -->|"rewrite to /api/v1/**<br/>adds Authorization header"| filters
    session --> filters
    live --> hub
    filters --> modules
    modules --> pg
    settler --> pg
    modules -->|"after commit: publish change"| redis
    redis -->|"subscribe"| hub
    modules <--> rzp
```

- The browser never holds the JWT. It lives in the httpOnly `genzpay_session` cookie, and `proxy.ts` adds it as a bearer token on the way to the backend. A second cookie, `genzpay_role`, lets the proxy route by role without decoding the token.
- The proxy forwards only `merchant/**`, `admin/**` and `auth/me`. Anything else, or a path with dots or encoded characters, gets 404.
- Idempotency keys are stored in Postgres, so a replay returns the first response even after a restart.
- Redis carries live events between backend instances: whichever instance commits a payment change publishes it, and every instance pushes it to the SSE streams it holds.

## Backend modules

```mermaid
flowchart LR
    auth["auth<br/>signup, login, JWT,<br/>invite accept, admin bootstrap"]
    merchant["merchant<br/>lifecycle, KYC, handles,<br/>admin review, team"]
    account["account<br/>wallets, settlement and<br/>system accounts"]
    ledger["ledger<br/>journals, postings,<br/>balances, locks"]
    payment["payment<br/>top-ups, wallet payments,<br/>refunds, gateway, live"]
    payout["payout<br/>withdrawals, settler"]
    webhook["webhook<br/>Razorpay events"]
    admin["admin<br/>platform overview"]
    common["common<br/>errors, idempotency,<br/>security, money, paging"]

    auth --> merchant
    auth --> account
    merchant --> account
    merchant --> ledger
    payment --> merchant
    payment --> account
    payment --> ledger
    payout --> merchant
    payout --> account
    payout --> ledger
    webhook --> payment
    admin --> merchant
    admin --> ledger
    admin --> payout
    account --> ledger
```

Every module depends on `common`. Each one has the same layers: `api` (controllers and DTOs), `service`, `domain` (entities and enums) and `repository`.

## Roles and what they reach

```mermaid
flowchart LR
    C["CUSTOMER"] --> W["/wallet/**, /payments/**,<br/>/merchants/{address}"]
    MA["MERCHANT_ADMIN"] --> M["/merchant/** read"]
    MA --> MW["refunds, KYC, payouts,<br/>team invites"]
    MV["MERCHANT_VIEWER"] --> M
    PA["PLATFORM_ADMIN"] --> A["/admin/**"]
    ANY["anyone"] --> P["signup, login,<br/>invite preview and accept,<br/>gateway webhook"]
```

Each rule is enforced twice: the dashboard hides what a role can't do, and the backend refuses it with `403` regardless.

## Running locally

```mermaid
flowchart LR
    dev["Your machine"]
    dev --> d3000["Dashboard :3000<br/>npm run dev"]
    dev --> b8080["Backend :8080<br/>./mvnw spring-boot:run"]
    dev --> dc["Docker Compose"]
    dc --> p5433[("Postgres :5433")]
    dc --> r6380[("Redis :6380")]
    b8080 --> p5433
    b8080 --> r6380
    d3000 --> b8080
    ngrok["ngrok fixed URL<br/>(only for real Razorpay webhooks)"] -.-> b8080
```
