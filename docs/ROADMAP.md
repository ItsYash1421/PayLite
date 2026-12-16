# Roadmap

| Step | Scope | Status |
| --- | --- | --- |
| 0 | Repo, rules, local Postgres and Redis | Done |
| 1 | Backend skeleton, auth, accounts, ledger core with tests | Done |
| 2 | Payments, refunds, state machine, Razorpay test-mode gateway and webhooks | Done |
| 3 | Dashboard: design system, login, overview, payments table, payment timeline, live updates | Done |
| 4 | Merchant onboarding and platform admin: KYC, review and approval, merchant handle and QR, team invites, settlements to bank | Done |
| 5 | Wallet app (React Native CLI): design system, onboarding and PIN, home, add money, pay by QR, history | Done |
| 6 | Feature flags and home banners from the backend with an admin console, reward cards and coins on the ledger, spends by period, pay again, raised Scan tab, new app icon, full-width home covers and image banners with uploaded creatives | Done |
| 7 | Outgoing merchant webhooks with outbox, HMAC signatures and backoff retries, webhook settings and delivery log in the dashboard, nightly and manual reconciliation against the ledger and Razorpay with an admin page | Done |
| 8 | k6 load test, deploy (Neon Postgres), demo video, final README | In progress: CI, load test and Neon database done |

## Proof targets
- k6: 10,000 concurrent payments, 0 double charges, ledger sums to zero.
- Reconciliation: 20 planted mismatches in a settlement file, all 20 caught.
- Load test: 10,000 wallet payments with 50 virtual users, all succeeded and the ledger balanced to the paisa; 429 payments a second, p95 107 ms, p99 134 ms, after peppered-HMAC PINs and a two-transaction payment path (first run: 92 a second, p95 950 ms) ([details](../loadtest/README.md#results)).
- Neon: all 21 migrations applied to the `production` branch; 200 payments through the API balanced to the paisa ([deploy](DEPLOY.md)).
