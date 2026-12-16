# Roadmap

| Step | Scope | Status |
| --- | --- | --- |
| 0 | Repo, rules, local Postgres and Redis | Done |
| 1 | Backend skeleton, auth, accounts, ledger core with tests | Done |
| 2 | Payments, refunds, state machine, Razorpay test-mode gateway and webhooks | Done |
| 3 | Dashboard: design system, login, overview, payments table, payment timeline, live updates | Done |
| 4 | Merchant onboarding and platform admin: KYC, review and approval, merchant handle and QR, team invites, settlements to bank | Done |
| 5 | Wallet app (React Native CLI): design system, onboarding and PIN, home, add money, pay by QR, history | In progress |
| 6 | Outgoing merchant webhooks with outbox and retries, reconciliation job and page | Planned |
| 7 | k6 load test, deploy (Neon Postgres), demo video, final README | Planned |

## Proof targets
- k6: 10,000 concurrent payments, 0 double charges, ledger sums to zero.
- Reconciliation: 20 planted mismatches in a settlement file, all 20 caught.
