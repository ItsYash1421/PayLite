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

    P->>D: Home banners, New banner: placement, title, CTA, audience, dates
    opt upload a creative
        P->>D: Upload image (PNG or JPEG)
        D->>S: POST /admin/banner-images?name= raw bytes (Idempotency-Key)
        S->>S: check magic bytes, decode, 1 MB and 4096 px caps, SHA-256
        S->>DB: insert banner_images, or return the image with the same SHA-256
    end
    D->>D: preview in the cover (375 x 460) or strip (343 x 120) frame,<br/>or drawn with the app's art and tones when there is no image
    D->>S: POST /admin/banners (Idempotency-Key)
    S->>S: validate lengths, image exists, a cover has an image, dates, CTA pairs
    S->>DB: insert banner
    P->>D: Layout on Home: strip shows one banner
    D->>S: PUT /admin/banner-slots/STRIP {layout: SINGLE, autoAdvanceSeconds, maxBanners}
    S->>DB: update banner_slots, who and when
    P->>D: Feature flags, switch SPENDS off
    D->>S: PUT /admin/flags/SPENDS {enabled: false}
    S->>DB: update flag, who and when

    C->>W: opens the app, or brings it back to the foreground
    W->>S: GET /app/config
    S->>DB: flags, slots, live banners, audience facts for this customer
    S->>S: keep banners live now and matching the audience<br/>(no payments, has payments, has coins),<br/>covers (HOME_HERO) then strips (HOME_BANNERS) by priority,<br/>one per slot when SINGLE, else up to its max
    S-->>W: {flags, banners with placement and imageUrl, slots with layout and auto-advance}
    W->>W: hide Spends tab, keep only allowed quick actions,<br/>covers behind the header, strips under the actions,<br/>tap opens only if its feature is on
    W->>S: GET /banner-images/{id} (public, no token)
    S-->>W: bytes, Cache-Control immutable for a year, ETag = SHA-256
    C->>W: taps a banner
    W->>W: route to Add money, Scan, Rewards, Spends, History or PIN
```

## Home layout

```mermaid
flowchart TB
    config["GET /app/config"] --> split{"placement"}
    split -->|HERO and HOME_HERO on| hero["Cover, one banner or a carousel<br/>full width behind the status bar,<br/>header and coins chip on top,<br/>light status bar while Home is focused"]
    split -->|STRIP and HOME_BANNERS on| strip["Strip, one banner or a carousel<br/>wide image cards with a peek of the next,<br/>drawn PromoBanner when there is no image"]
    hero --> balance["Balance card overlaps the cover's lower edge"]
    split -->|no cover| plain["Plain header on the page background"]
    plain --> balance
    balance --> actions["Quick actions"] --> strip --> again{"shops paid before"}
    again -->|none| first["Make your first payment banner"]
    again -->|1 or 2| rows["Pay again rows with a Pay button<br/>and a Pay a new shop row"]
    again -->|3 or more| grid["Pay again grid, four across,<br/>with a New shop tile"]
```

Each placement has a row in `banner_slots`, changed from the console's Layout on Home card. `SINGLE` sends only the top banner and the app draws it without dots; `CAROUSEL` sends up to `max_banners` and advances every `auto_advance_seconds` (0 means swipe only). Out of the box the cover carousel advances every 6 s with a slow zoom and the strip every 5 s. Carousels pause while a finger is on them and stay still with Reduce Motion on. `V18__create_banner_slots` also paused two of the three launch covers, so only "Pay any shop in one scan" is live; they come back from Home banners in the console. Images fade in when they load. A cover image is 1125 × 1380 and a strip 1029 × 360 (3× the point size); the launch creatives are seeded by `V17__seed_launch_creatives` from `backend/src/main/resources/banner-art/`. They pair AI illustrations without text with type set afterwards (Instrument Serif italic and Inter), so headlines stay sharp and spelled right.

Turning a flag off also stops its writes on the server: `POST /wallet/payments` with `SCAN_PAY` off and `POST /wallet/top-ups` with `ADD_MONEY` off return `403 FEATURE_DISABLED`. A deep link into a paused screen shows the `FeatureGate` paused state instead. Covered by `AppConfigIT`, `BannerImagesIT`, `BannerSlotsIT`, the app's `flags.test.ts` and the dashboard's `app-config.spec.ts`.
