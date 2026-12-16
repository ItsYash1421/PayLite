# GenzPay merchant dashboard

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

The seed script creates a demo merchant (`demo-merchant@genzpay.test`; its password is in the script) and six customers. It adds about 45 payments spread over 14 days, including refunds and one failed payment. With `--live`, a customer then pays every few seconds.

| Variable | Default | Meaning |
| --- | --- | --- |
| `GENZPAY_API_URL` | `http://localhost:8080` | Where the backend runs (server side only) |

## Screens

| Route | What it shows |
| --- | --- |
| `/login`, `/signup` | Merchant sign-in and sign-up. Customer accounts are turned away |
| `/` | Settlement balance; collections, success rate, refunds and net for 7, 14 or 30 days; daily collections chart; latest payments |
| `/payments` | Every payment, filtered by status (kept in the URL) and paged |
| `/payments/[id]` | Amount, status and fee breakdown, status timeline, refunds, and a refund dialog for admins |

Every screen has loading skeletons, an empty state and an error state with retry. Light mode is the default; the dark mode toggle is remembered.

## How it works

- **Session.** `/api/session` logs in against the backend and keeps the JWT in an httpOnly, SameSite=Lax cookie. Browser JavaScript never sees the token.
- **Backend proxy.** `src/proxy.ts` redirects signed-out visitors to `/login`. It forwards `/api/backend/merchant/**` and `/api/backend/auth/me` to the backend with the `Authorization` header added. Every other path, and any path containing dots or encoded characters, gets 404.
- **Live updates.** `/api/live` pipes the backend's server-sent events stream straight through. A Next rewrite would buffer it.
  - The client reads the stream with `fetch`, reconnecting with backoff from 1 s up to 30 s.
  - On each `payment` event it refreshes payments, overview and balance, and shows a toast for new money. The dot in the top bar shows Live, Connecting or Reconnecting.
- **Money.** Amounts stay integer paise end to end. The refund form parses rupee text into paise with string arithmetic, never floats.
- **Idempotency.** Every POST sends an `Idempotency-Key`. A refund keeps the same key across retries until it succeeds, so a double click can't refund twice.

## Structure

```
src/
├── app/            routes only: pages, layouts, /api/session, /api/live
├── components/ui/  design system: Button, Card, Input, AmountText, Avatar, Badge, Sheet,
│                   ListItem, EmptyState, ErrorState, Skeleton, Toast, SegmentedControl, Pagination
├── features/       auth, overview, payments, live, shell, theme (components, hooks, api per feature)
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

Playwright drives Chromium against the real stack: the dashboard on port 3000 (started for you if it isn't running) and the backend on 8080 with the simulated gateway. Each test signs up its own merchant and a funded customer through the API, so it needs no seed data.

```bash
npx playwright install chromium
```

```bash
npm run test:e2e
```

The tests read `RAZORPAY_KEY_SECRET` from the repo's `.env` (or the environment) to sign simulated top-ups. They cover:

- the sign-in redirect and its `next` return path, a wrong password, and sign-up through sign-out
- the overview totals against the ledger, a live payment arriving without a reload, and the remembered dark mode
- status filters kept in the URL, a refund in two steps down to a zero balance, and an unknown payment
- the phone layout: tabs, payment rows and the refund dialog as a bottom sheet
