# GenzPay

A full-stack payments platform: a wallet app for customers, a dashboard for merchants, and a ledger-backed payments service behind both.

## What it does

- **Wallet app** (React Native CLI): add money through Razorpay's native checkout, pay a shop by QR, deep link or handle, pay again in one tap, reward cards that flip to reveal coins, spends by week, month, year or any dates as charts, an illustrated home cover and image banners plus feature flags served by the backend, payment PIN with lockout, history by period with timelines, a PDF receipt to share or save for every payment, wallet statements as a designed PDF or CSV, springy motion and haptics, light and dark. Its screens update over the air from GenzPay's own server, with crash fallback and rollback.
- **Merchant dashboard** (Next.js): KYC onboarding, live payments, refunds, payment timelines, QR code, bank settlements, team invites, webhook delivery log, reconciliation.
- **Admin console** (Next.js): the platform admin reviews KYC, approves, rejects or suspends merchants, watches fees and payouts, uploads banner creatives, publishes home covers and strips to the app and sets each as one banner or a carousel, switches features on and off, and rolls out or rolls back over-the-air app updates.
- **Payments service** (Spring Boot): double-entry ledger, idempotent APIs, payment state machine, gateway webhooks, outgoing webhooks with retries, nightly reconciliation.

![Merchant dashboard](docs/screenshots/dashboard-overview-light.jpg)

| Wallet home | Spends | Reward won | Rewards | Pay |
| --- | --- | --- | --- | --- |
| ![Wallet home](docs/screenshots/wallet-home.jpg) | ![Spends](docs/screenshots/wallet-spends.jpg) | ![Reward won](docs/screenshots/wallet-reward-won.jpg) | ![Rewards](docs/screenshots/wallet-rewards.jpg) | ![Pay](docs/screenshots/wallet-pay.jpg) |

## Architecture

```
wallet-app (RN CLI) ──┐
                      ├──► backend (Spring Boot) ──► PostgreSQL (ledger, payments)
dashboard (Next.js) ──┘            │            └──► Redis (rate limits, idempotency, live events)
                                   └──► Razorpay / Stripe (test mode)
```

Full diagrams: [system design](docs/architecture/system-design.md), [end-to-end flow](docs/architecture/flows/end-to-end.md), and [everything else](docs/architecture/README.md).

## Over-the-air app updates

Flags and banners change what the app shows; app updates change the app itself. `npm run publish-update -- --platform android --message "..."` (in `wallet-app/`) bundles the JavaScript, compiles it to Hermes bytecode, and uploads only the files the server doesn't already have, by SHA-256. Phones check on open, download and verify in the background, and switch on the next launch, or straight away when the update is mandatory. A bundle that crashes is dropped on the next launch, and an admin can roll any update back from the console. Native changes still need a store build. How it works: [app updates flow](docs/architecture/flows/app-updates.md).

| Admin console | Update ready | Applied |
| --- | --- | --- |
| ![App updates](docs/screenshots/admin-app-updates.jpg) | ![Update ready](docs/screenshots/wallet-android-update-ready.jpg) | ![Applied](docs/screenshots/wallet-android-update-applied.jpg) |

## Repository layout

| Folder | What lives there |
| --- | --- |
| `backend/` | Spring Boot payments service |
| `dashboard/` | Next.js merchant dashboard |
| `wallet-app/` | React Native CLI wallet app (iOS and Android) |
| `infra/` | Docker Compose for local Postgres and Redis |
| `loadtest/` | k6 load tests |
| `docs/` | [Architecture diagrams](docs/architecture/README.md): system design, data model, ledger, state machines and every flow |

## Run locally

```bash
cp .env.example .env
docker compose -f infra/docker-compose.yml up -d
```

Each app has its own README with run steps: [backend](backend/README.md), [dashboard](dashboard/README.md), [wallet app](wallet-app/README.md).

To fill the dashboard with demo data, start the backend with `GATEWAY_PROVIDER=simulated` and run `node scripts/seed-demo.mjs`. Add `--live` to keep a demo customer paying every few seconds.

## Roadmap

1. Ledger, wallet accounts and auth (done)
2. Payments, refunds and gateway webhooks (done)
3. Merchant dashboard (done)
4. Merchant onboarding, KYC review, QR, team and payouts (done)
5. Wallet app (done)
6. Feature flags, home banners, rewards and spends (done)
7. Outgoing webhooks and reconciliation (done)
   - Over-the-air app updates (done)
8. Load test, deploy and demo

Details in [docs/ROADMAP.md](docs/ROADMAP.md).

## Money rules

- Amounts are stored as integer paise, never floating point.
- Balances are derived from ledger entries; no balance is edited directly.
- Every write API takes an `Idempotency-Key` header.
- All payment gateways run in test mode.
