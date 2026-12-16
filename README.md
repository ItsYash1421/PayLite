# GenzPay

A full-stack payments platform: a wallet app for customers, a dashboard for merchants, and a ledger-backed payments service behind both.

## What it does

- **Wallet app** (React Native): add money, pay a merchant by QR, send and split with friends, transaction history, PIN lock.
- **Merchant dashboard** (Next.js): KYC onboarding, live payments, refunds, payment timelines, QR code, bank settlements, team invites, webhook delivery log, reconciliation.
- **Admin console** (Next.js): the platform admin reviews KYC, approves, rejects or suspends merchants, and watches fees and payouts.
- **Payments service** (Spring Boot): double-entry ledger, idempotent APIs, payment state machine, gateway webhooks, outgoing webhooks with retries, nightly reconciliation.

![Merchant dashboard](docs/screenshots/dashboard-overview-light.jpg)

## Architecture

```
wallet-app (RN CLI) ──┐
                      ├──► backend (Spring Boot) ──► PostgreSQL (ledger, payments)
dashboard (Next.js) ──┘            │            └──► Redis (rate limits, idempotency, live events)
                                   └──► Razorpay / Stripe (test mode)
```

Full diagrams: [system design](docs/architecture/system-design.md), [end-to-end flow](docs/architecture/flows/end-to-end.md), and [everything else](docs/architecture/README.md).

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

Each app has its own README with run steps: [backend](backend/README.md), [dashboard](dashboard/README.md).

To fill the dashboard with demo data, start the backend with `GATEWAY_PROVIDER=simulated` and run `node scripts/seed-demo.mjs`. Add `--live` to keep a demo customer paying every few seconds.

## Roadmap

1. Ledger, wallet accounts and auth
2. Payments, refunds and gateway webhooks
3. Merchant dashboard
4. Wallet app
5. Outgoing webhooks, reconciliation and roles
6. Load test, deploy and demo

## Money rules

- Amounts are stored as integer paise, never floating point.
- Balances are derived from ledger entries; no balance is edited directly.
- Every write API takes an `Idempotency-Key` header.
- All payment gateways run in test mode.
