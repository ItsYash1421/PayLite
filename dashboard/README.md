# GenzPay merchant dashboard

Next.js 16 (App Router), TypeScript strict, Tailwind CSS 4, TanStack Query and Recharts.

| Overview (dark) | Overview (light) |
| --- | --- |
| ![Overview in dark mode](../docs/screenshots/dashboard-overview-dark.jpg) | ![Overview in light mode](../docs/screenshots/dashboard-overview-light.jpg) |

| Payment detail after a refund | Phone |
| --- | --- |
| ![Payment timeline and breakdown](../docs/screenshots/dashboard-payment-refund.jpg) | ![Phone layout](../docs/screenshots/dashboard-mobile.jpg) |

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
| `/` | Settlement balance; volume, success rate, refunds and net for 7, 14 or 30 days; daily volume chart; latest payments |
| `/payments` | Every payment, filtered by status (kept in the URL) and paged |
| `/payments/[id]` | Status timeline, fee breakdown, refunds, and a refund sheet for admins |

Every screen has loading skeletons, an empty state and an error state with retry. Dark mode is the default; the toggle is remembered.

## How it works

- **Session.** `/api/session` logs in against the backend and keeps the JWT in an httpOnly, SameSite=Lax cookie. Browser JavaScript never sees the token.
- **Backend proxy.** `src/proxy.ts` redirects signed-out visitors to `/login`. It forwards `/api/backend/merchant/**` and `/api/backend/auth/me` to the backend with the `Authorization` header added. Every other path, and any path containing dots or encoded characters, gets 404.
- **Live updates.** `/api/live` pipes the backend's server-sent events stream straight through. A Next rewrite would buffer it.
  - The client reads the stream with `fetch`, reconnecting with backoff from 1 s up to 30 s.
  - On each `payment` event it refreshes payments, overview and balance, and shows a toast for new money. The badge in the header shows Live, Connecting or Reconnecting.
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
└── proxy.ts        auth redirects and backend forwarding
```

## Checks

```bash
npm run lint
npm run typecheck
npm test
npm run build
```
