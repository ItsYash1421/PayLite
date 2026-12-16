# GenzPay merchant dashboard and admin console

Next.js 16 (App Router), TypeScript strict, Tailwind CSS 4, TanStack Query and Recharts.

Minimal, light-first look in the spirit of Paytm for Business: white cards with thin borders, navy text and one cyan accent. The screens were designed in Figma first ([GenzPay Merchant Dashboard](https://www.figma.com/design/rIwLw1YIaupXaI3yGHMC0T)), then built to match.

| Overview | Payments |
| --- | --- |
| ![Overview](../docs/screenshots/dashboard-overview-light.jpg) | ![Payments list](../docs/screenshots/dashboard-payments.jpg) |

| Refund dialog | Sign in |
| --- | --- |
| ![Payment detail with the refund dialog](../docs/screenshots/dashboard-payment-refund.jpg) | ![Sign in](../docs/screenshots/dashboard-login.jpg) |

| Dark mode | Phone |
| --- | --- |
| ![Overview in dark mode](../docs/screenshots/dashboard-overview-dark.jpg) | ![Phone layout](../docs/screenshots/dashboard-mobile.jpg) |

| KYC | Under review |
| --- | --- |
| ![KYC form for a new merchant](../docs/screenshots/dashboard-kyc.jpg) | ![Application under review](../docs/screenshots/dashboard-under-review.jpg) |

| QR code | Settlements |
| --- | --- |
| ![Merchant QR code](../docs/screenshots/dashboard-qr.jpg) | ![Settlements with a paid payout](../docs/screenshots/dashboard-settlements.jpg) |

| Admin overview | Merchant review |
| --- | --- |
| ![Admin overview with the review queue](../docs/screenshots/admin-overview.jpg) | ![Merchant review with KYC checks](../docs/screenshots/admin-review.jpg) |

| Admin payouts | Team |
| --- | --- |
| ![Payouts across the platform](../docs/screenshots/admin-payouts.jpg) | ![Team members and invites](../docs/screenshots/dashboard-team.jpg) |

| Home banners | Feature flags |
| --- | --- |
| ![Home covers and strips with their creatives](../docs/screenshots/admin-home-banners.jpg) | ![Feature flags for the wallet app](../docs/screenshots/admin-feature-flags.jpg) |

| Cover editor |
| --- |
| ![Editing a cover with the image library](../docs/screenshots/admin-cover-editor.jpg) |

| Webhooks | Webhook delivery |
| --- | --- |
| ![Endpoints and the delivery log](../docs/screenshots/dashboard-webhooks.jpg) | ![A delivery with its attempts and payload](../docs/screenshots/dashboard-webhook-delivery.jpg) |

| Reconciliation | Reconciliation run |
| --- | --- |
| ![Runs and the summary](../docs/screenshots/admin-reconciliation.jpg) | ![Mismatches of one run, open and resolved](../docs/screenshots/admin-reconciliation-run.jpg) |

## Run

The backend must be running on port 8080 (see [backend/README.md](../backend/README.md)).

```bash
cd dashboard
npm install
npm run dev
```

Open http://localhost:3000 and sign in with a merchant account, or create one at `/signup`.

To fill it with demo data, run the backend with the simulated gateway, then use the seed script from the repo root:

```bash
GATEWAY_PROVIDER=simulated ./mvnw spring-boot:run
```

```bash
node scripts/seed-demo.mjs --live
```

The seed script creates a demo merchant (`demo-merchant@genzpay.test`; its password is in the script) and six customers. It adds about 45 payments spread over 14 days, including refunds, one failed payment and one bank payout. It also leaves three applications in the admin's review queue. With `--live`, a customer then pays every few seconds.

The platform admin signs in with `GENZPAY_ADMIN_EMAIL` and `GENZPAY_ADMIN_PASSWORD` from `.env` and lands on `/admin`.

| Variable | Default | Meaning |
| --- | --- | --- |
| `GENZPAY_API_URL` | `http://localhost:8080` | Where the backend runs (server side only) |

## Screens

| Route | What it shows |
| --- | --- |
| `/login`, `/signup` | Merchant and admin sign-in, merchant sign-up. Customer accounts are turned away |
| `/` | Before approval: the KYC form, then "under review", or the rejection reason with the form to fix it. Once active: settlement balance; collections, success rate, refunds and net for 7, 14 or 30 days; daily collections chart; latest payments |
| `/payments` | Every payment, filtered by status (kept in the URL) and paged |
| `/payments/[id]` | Amount, status and fee breakdown, status timeline, refunds, and a refund dialog for admins |
| `/qr` | The merchant's QR and payment address, a printable PNG poster and copy buttons |
| `/settlements` | Balance available to withdraw, a withdraw dialog for admins, and payouts with their bank reference |
| `/team` | Members and pending invites; admins create one-time viewer invite links and revoke them |
| `/invite/[token]` | Public page where an invited viewer sets a name and password |
| `/admin` | Platform admin: applications waiting, active merchants, platform fees, payouts in flight, review queue |
| `/admin/merchants`, `/admin/merchants/[id]` | Merchants by status; the review page shows KYC, automatic checks, balance, history, and approve, reject, suspend or reinstate |
| `/admin/payouts` | Every merchant payout, filtered by status |
| `/admin/banners` | Banners on the wallet app's Home: covers and strips. Set each place to one banner or a carousel, with its timer and size. Upload a creative or pick one from the library, preview it in its real frame, then create, edit, pause or delete |
| `/admin/flags` | Switch wallet app features on and off; phones pick it up within a minute |

Every screen has loading skeletons, an empty state and an error state with retry. Light mode is the default; the dark mode toggle is remembered.

## How it works

- **Session.** `/api/session` logs in against the backend and keeps the JWT in an httpOnly, SameSite=Lax cookie. Browser JavaScript never sees the token. A second cookie holds the role, so the proxy can route without decoding the token.
- **Roles.** Platform admins only reach `/admin/**`; merchant admins and viewers only reach the merchant pages. Each role lands on its own home after sign-in. Viewers see no refund, withdraw or invite buttons, and the backend refuses those calls anyway.
- **Backend proxy.** `src/proxy.ts` redirects signed-out visitors to `/login`. It forwards `/api/backend/merchant/**`, `/api/backend/admin/**` and `/api/backend/auth/me` to the backend with the `Authorization` header added. Every other path, and any path containing dots or encoded characters, gets 404.
- **Live updates.** `/api/live` pipes the backend's server-sent events stream straight through. A Next rewrite would buffer it.
  - The client reads the stream with `fetch`, reconnecting with backoff from 1 s up to 30 s.
  - On each `payment` event it refreshes payments, overview and balance, and shows a toast for new money. The dot in the top bar shows Live, Connecting or Reconnecting.
- **Money.** Amounts stay integer paise end to end. The refund form parses rupee text into paise with string arithmetic, never floats.
- **Idempotency.** Every POST sends an `Idempotency-Key`. Refunds, withdrawals, invites and review decisions keep the same key across retries until they succeed (`useIdempotentMutation`), so a double click can't do anything twice.
- **QR.** The QR is drawn with `qrcode` from the backend's `genzpay://pay?pa=…&pn=…` payload. The poster PNG is drawn on a canvas using colours from the token file.

## Structure

```
src/
├── app/            routes only: pages, layouts, /api/session, /api/live
├── components/ui/  design system: Button, Card, Input, Select, AmountText, Avatar, Badge, Sheet,
│                   ListItem, EmptyState, ErrorState, Skeleton, Toast, SegmentedControl, Pagination,
│                   DataTable, PagedCard, QueryView, StatTile, Notice, DetailList, CopyButton
├── features/       auth, overview, payments, business (KYC), qr, settlements, team, admin,
│                   live, shell, theme (components, hooks, api per feature)
├── lib/            api client, query client, formatters, SSE parser
├── theme/          tokens.css: colours, radii, type scale, shadows, motion for light and dark
e2e/                Playwright end-to-end tests and their backend helpers
└── proxy.ts        auth redirects and backend forwarding
```

## Checks

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

### End-to-end tests

Playwright drives Chromium against the real stack: the dashboard on port 3000 (started for you if it isn't running) and the backend on 8080 with the simulated gateway. Each test signs up its own merchant, submits its KYC and has the platform admin approve it, then funds a customer, all through the API, so it needs no seed data.

```bash
npx playwright install chromium
```

```bash
npm run test:e2e
```

The tests read `RAZORPAY_KEY_SECRET` (to sign simulated top-ups) and `GENZPAY_ADMIN_EMAIL` and `GENZPAY_ADMIN_PASSWORD` from the repo's `.env` or the environment. They cover:

- the sign-in redirect and its `next` return path, a wrong password, and sign-up through sign-out
- the overview totals against the ledger, a live payment arriving without a reload, and the remembered dark mode
- status filters kept in the URL, a refund in two steps down to a zero balance, and an unknown payment
- the phone layout: tabs, payment rows and the refund dialog as a bottom sheet
- KYC with a mismatched account number, admin approval, and the live QR; rejection with a reason and resubmission; merchants kept out of `/admin`
- a viewer invite accepted once, a reused link refused, and no withdraw button for viewers
- a withdrawal capped at the balance, then settled by the bank with a UTR
