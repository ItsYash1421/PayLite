# System design

## Context

```mermaid
flowchart LR
    customer(["Customer"])
    merchant(["Merchant admin or viewer"])
    admin(["Platform admin"])

    subgraph genzpay["GenzPay"]
        wallet["Wallet app<br/>React Native CLI<br/>iOS and Android"]
        dashboard["Dashboard and admin console<br/>Next.js"]
        backend["Payments service<br/>Spring Boot"]
    end

    razorpay["Razorpay<br/>test mode"]
    bank["Bank<br/>(simulated)"]

    customer --> wallet
    merchant --> dashboard
    admin --> dashboard
    wallet -->|"REST + JWT"| backend
    wallet -->|"native checkout"| razorpay
    dashboard -->|"REST + JWT, SSE"| backend
    backend -->|"orders, capture"| razorpay
    razorpay -->|"webhooks"| backend
    backend -->|"signed webhooks"| shop["Merchant server"]
    backend -->|"payouts"| bank
```

## Containers

```mermaid
flowchart TB
    subgraph phone["Phone (wallet app)"]
        screens["React Native screens<br/>TanStack Query"]
        keychain["Keychain<br/>JWT and expiry"]
        rzpsdk["Razorpay native SDK<br/>react-native-razorpay"]
        camera["Camera QR scanner<br/>react-native-camera-kit"]
        loader["Update loader<br/>picks built-in or downloaded<br/>JS bundle at launch"]
    end

    subgraph devbox["Developer machine"]
        publish["publish-update script<br/>bundle, hermesc, sha256"]
    end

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
        modules["Feature modules<br/>auth · account · ledger · payment ·<br/>merchant · payout · admin · webhook ·<br/>reconciliation · appupdate"]
        hub["MerchantEventHub<br/>SSE emitters per merchant"]
        settler["Scheduled jobs<br/>PayoutSettler · WebhookDispatcher ·<br/>ReconciliationScheduler"]
    end

    subgraph data["Data stores"]
        pg[("PostgreSQL<br/>16 locally, Neon in production<br/>ledger, payments, merchants,<br/>idempotency keys")]
        redis[("Redis 7<br/>pub/sub channel<br/>genzpay:merchant-events")]
    end

    subgraph external["External"]
        rzp["Razorpay test mode"]
    end

    screens -->|"/api/v1/** + Authorization: Bearer JWT<br/>Idempotency-Key on every POST"| filters
    screens --- keychain
    screens --- camera
    screens --> rzpsdk
    loader --> screens
    screens -->|"GET /app-updates/latest and blobs<br/>no sign-in"| filters
    publish -->|"admin: release, blobs, publish"| filters
    rzpsdk --> rzp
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

- The wallet app talks to the backend directly. Its JWT is kept in the iOS Keychain or Android Keystore through `react-native-keychain`, and a `401` signs the customer out.
- The browser never holds the JWT. It lives in the httpOnly `genzpay_session` cookie, and `proxy.ts` adds it as a bearer token on the way to the backend. A second cookie, `genzpay_role`, lets the proxy route by role without decoding the token.
- The proxy forwards only `merchant/**`, `admin/**` and `auth/me`. Anything else, or a path with dots or encoded characters, gets 404.
- Idempotency keys are stored in Postgres, so a replay returns the first response even after a restart.
- Redis carries live events between backend instances: whichever instance commits a payment change publishes it, and every instance pushes it to the SSE streams it holds.

## Wallet app structure

```mermaid
flowchart LR
    subgraph app["src/app"]
        root["App.tsx<br/>providers, theme,<br/>deep links"]
        nav["RootNavigator<br/>session gate, PIN gate,<br/>tabs and stack"]
    end
    subgraph features["src/features"]
        fauth["auth<br/>sign in, sign up,<br/>Keychain session"]
        fpin["pin<br/>set and change PIN"]
        fwallet["wallet<br/>balance, home"]
        fconfig["app-config<br/>flags, FeatureGate,<br/>refresh on foreground"]
        fbanner["banners<br/>cover and strip carousels,<br/>image fade-in, CTA routing"]
        freward["rewards<br/>coins, flip cards,<br/>redeem"]
        fspend["spends<br/>periods, custom dates,<br/>bar chart, categories, shops"]
        fagain["pay-again<br/>recent shops"]
        fpay["pay<br/>scan, merchant lookup,<br/>PIN sheet, result"]
        ftop["top-up<br/>Razorpay checkout"]
        fhist["history<br/>periods, custom dates,<br/>filters, detail, receipt,<br/>statement export"]
        fprof["profile"]
        fupdate["app-update<br/>check, download, verify,<br/>stage, restart sheet"]
    end
    subgraph shared["Shared"]
        ui["components/ui<br/>Button, Card, Sheet, PinPad, Logo,<br/>RangeCalendar, DateRangeSheet,<br/>PeriodChips, Reveal, QueryView, Toast ..."]
        lib["lib<br/>api client, file download,<br/>share and save, idempotency keeper,<br/>calendar, formatters, QR parser,<br/>haptics, count-up"]
        theme["theme<br/>colour, type and<br/>motion tokens, light and dark"]
    end

    root --> nav --> features
    features --> ui
    features --> lib
    ui --> theme
```

Motion comes from one place too: spring settings in `theme` (`press`, `settle`, `pop`), the `Reveal` wrapper for staggered entrances, and `lib/haptics` for taps, selections, success and errors. Screens never pick their own timings.

Home, the tab bar and the money screens read one config query (`GET /app/config`): the feature flags and the banners chosen for this customer. It refetches every minute and whenever the app comes back to the foreground, so a flag or banner changed in the admin console reaches phones without an app release. A flag that is off removes its tab and quick action, and `FeatureGate` shows a paused screen to anyone who arrives by deep link. Banner creatives are uploaded in the admin console, stored in Postgres and served by the public `GET /api/v1/banner-images/{id}` with a year-long immutable cache and the SHA-256 as ETag, so phones download each image once.

The JavaScript itself can change without a store release. A small native loader on each platform (`UpdatableBundleLoader` on Android, `UpdateBoot` in `SceneDelegate.bundleURL()` on iOS) chooses at launch between the bundle built into the app and one downloaded from GenzPay, and falls back if a new one crashes. See [Over-the-air app updates](flows/app-updates.md).

Every POST carries an `Idempotency-Key`. One keeper in `lib` decides when a key is reused: only when the same input is retried after a network failure. Once the server has answered, even with an error, the next attempt gets a new key.

## Backend modules

```mermaid
flowchart LR
    auth["auth<br/>signup, login, JWT,<br/>invite accept, admin bootstrap"]
    merchant["merchant<br/>lifecycle, KYC, handles,<br/>admin review, team"]
    account["account<br/>wallets, settlement and<br/>system accounts"]
    ledger["ledger<br/>journals, postings,<br/>balances, locks"]
    payment["payment<br/>top-ups, wallet payments,<br/>refunds, receipts, gateway, live"]
    payout["payout<br/>withdrawals, settler"]
    webhook["webhook<br/>Razorpay events in,<br/>merchant webhooks out"]
    admin["admin<br/>platform overview"]
    appconfig["appconfig<br/>feature flags, banners, banner slots,<br/>banner images, audience facts"]
    reward["reward<br/>cards, coins,<br/>redemptions"]
    spend["spend<br/>spends by period or<br/>custom dates, pay again"]
    statement["statement<br/>wallet statement,<br/>CSV and PDF"]
    reconciliation["reconciliation<br/>nightly and manual runs,<br/>mismatches"]
    appupdate["appupdate<br/>releases, blobs by sha256,<br/>publish, roll back, latest"]
    common["common<br/>errors, idempotency, security,<br/>money, paging, dates, PDF, events"]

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
    payment --> reward
    payment --> appconfig
    reward --> appconfig
    reward --> ledger
    reward --> account
    spend --> appconfig
    statement --> ledger
    statement --> account
    statement --> payment
    statement --> auth
    payment -.->|"WebhookEvent"| webhook
    payout -.->|"WebhookEvent"| webhook
    reconciliation --> ledger
    reconciliation --> payment
    reconciliation --> payout
```

Statements are read from the ledger and drawn as PDF by openhtmltopdf from an XHTML template with the Inter fonts embedded, so the file looks the same on every device. Payment receipts go through the same `HtmlPdfRenderer` in `common/pdf`.

The app shares a downloaded file through the system share sheet: on Android a small `FileShare` native module hands a `FileProvider` uri to an `ACTION_SEND` chooser, on iOS the React Native share sheet takes the file url. Saving puts the file in Downloads/GenzPay on Android (MediaStore) and in the app's Documents folder on iOS, which the Files app shows under GenzPay.

Payment and payout services publish a `WebhookEvent` (in `common/events`) inside the transaction that moves the money; the `webhook` module's outbox listener stores it with that transaction, and `WebhookDispatcher` sends it later. The publishers never depend on the webhook module, only on the event record.

Every module depends on `common`. Each one has the same layers: `api` (controllers and DTOs), `service`, `domain` (entities and enums) and `repository`.

## Roles and what they reach

```mermaid
flowchart LR
    C["CUSTOMER"] --> W["/wallet/**, /payments/**,<br/>/merchants/{address}, /app/config,<br/>/rewards/**, /spends, /payees"]
    MA["MERCHANT_ADMIN"] --> M["/merchant/** read"]
    MA --> MW["refunds, KYC, payouts,<br/>team invites, webhook endpoints"]
    MV["MERCHANT_VIEWER"] --> M
    PA["PLATFORM_ADMIN"] --> A["/admin/**<br/>including flags, banners,<br/>reconciliation and app releases"]
    ANY["anyone"] --> P["signup, login,<br/>invite preview and accept,<br/>gateway webhook,<br/>latest app update and its files"]
```

Each rule is enforced twice: the dashboard hides what a role can't do, and the backend refuses it with `403` regardless.

## Running locally

```mermaid
flowchart LR
    dev["Your machine"]
    dev --> d3000["Dashboard :3000<br/>npm run dev"]
    dev --> m8088["Metro :8088<br/>npx react-native start"]
    m8088 --> sim["iOS Simulator or<br/>Android emulator"]
    sim --> b8080
    dev --> b8080["Backend :8080<br/>./mvnw spring-boot:run"]
    dev --> dc["Docker Compose"]
    dc --> p5433[("Postgres :5433")]
    dc --> r6380[("Redis :6380")]
    b8080 --> p5433
    b8080 --> r6380
    d3000 --> b8080
    ngrok["ngrok fixed URL<br/>(only for real Razorpay webhooks)"] -.-> b8080
```
