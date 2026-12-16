# Feature flags and home banners

The admin console changes what every phone shows, with no app release.

```mermaid
sequenceDiagram
    autonumber
    actor P as Platform admin
    participant D as Admin console
    participant S as Backend
    participant DB as Postgres
    participant W as Wallet app
    actor C as Customer

    P->>D: Home banners, New banner: title, art, tone, CTA, audience, dates
    D->>D: live preview drawn with the app's art and tones
    D->>S: POST /admin/banners (Idempotency-Key)
    S->>S: validate lengths, https image, dates, CTA pairs
    S->>DB: insert banner
    P->>D: Feature flags, switch SPENDS off
    D->>S: PUT /admin/flags/SPENDS {enabled: false}
    S->>DB: update flag, who and when

    C->>W: opens the app, or brings it back to the foreground
    W->>S: GET /app/config
    S->>DB: flags, live banners, audience facts for this customer
    S->>S: keep banners live now and matching the audience<br/>(no payments, has payments, has coins), top 6 by priority
    S-->>W: {flags, banners}
    W->>W: hide Spends tab, keep only allowed quick actions,<br/>carousel shows banners, CTA only if its feature is on
    C->>W: taps a banner CTA
    W->>W: route to Add money, Scan, Rewards, Spends, History or PIN
```

Turning a flag off also stops its writes on the server: `POST /wallet/payments` with `SCAN_PAY` off and `POST /wallet/top-ups` with `ADD_MONEY` off return `403 FEATURE_DISABLED`. A deep link into a paused screen shows the `FeatureGate` paused state instead. Covered by `AppConfigIT` and the dashboard's `app-config.spec.ts`.
