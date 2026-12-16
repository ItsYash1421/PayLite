# GenzPay — working rules

GenzPay is the owner's personal resume project: a full-stack payments platform (wallet app, merchant dashboard, ledger-backed payments service). The product name is GenzPay; the repository and folder keep the name PayLite. It is built step by step and pushed to https://github.com/ItsYash1421/PayLite.

## Kept separate from the Work folder
- This project has nothing to do with `~/Desktop/Work` (HeartCraft). Never write to the Work folder, its Claude memory (`~/.claude/projects/-Users-yashkumarmeena-Desktop-Work/memory/`) or its Obsidian vault (`~/Desktop/Work/Work-Heartcraft-Projects/`).
- Work code may be read for reference only. Never copy HeartCraft code, data, keys or URLs into GenzPay.
- GenzPay's own durable notes go in this repo's `docs/` and in this folder's own Claude memory.

## Commits and pushes
- Small commits, one logical change each (a migration, an entity, a service, a screen). Never one big commit.
- Push to `origin main` at the end of each finished step.
- Commit messages: short imperative subject. No `Co-Authored-By` or any Claude attribution line.
- Never commit `.env` or any secret. `.env.example` holds placeholders only.

## Code style
- No comments in code. Names carry the meaning.
- Reusable pieces first: shared UI components, shared hooks, shared API client, shared error handling. No copy-paste between screens or modules.
- Feature-based folders on every side (below). One responsibility per file.
- TypeScript strict on both front ends.

## Stack
| Part | Stack |
| --- | --- |
| `backend/` | Java 17, Spring Boot 3, Maven, Spring Data JPA, Flyway, PostgreSQL 16, Redis 7, Spring Security with JWT, Testcontainers, JUnit 5 |
| `dashboard/` | Next.js (App Router), TypeScript, Tailwind CSS, TanStack Query, Recharts |
| `wallet-app/` | React Native CLI (bare, no Expo), TypeScript, React Navigation, TanStack Query, Reanimated, react-native-razorpay |
| `loadtest/` | k6 |

Local services: `docker compose --env-file .env -f infra/docker-compose.yml up -d` gives Postgres on 5433 and Redis on 6380.

## Backend structure
Base package `com.genzpay`, one package per feature, each with the same layers:
```
com.genzpay
├── common        (errors, idempotency, security, config, money, pagination)
├── auth          (signup, login, JWT, roles)
├── account       (wallet and merchant accounts)
├── ledger        (journal entries, postings, balances)
├── payment       (payments, refunds, state machine, gateway)
├── webhook       (incoming gateway events, outgoing merchant webhooks, outbox)
└── reconciliation
    each feature: api/ (controllers, request/response DTOs) · service/ · domain/ (entities, enums) · repository/
```
- Schema changes only through Flyway migrations (`V1__...sql`), never `ddl-auto`.
- One global exception handler returning a consistent error body.

## Money rules
- Amounts are `long` paise. Never `double`, never `float`.
- Double-entry: every movement is a journal with postings that sum to zero. Balances are derived, never edited.
- Every write endpoint requires an `Idempotency-Key` header; a repeat returns the first response.
- Concurrent spends on one account are serialised (row lock or optimistic version), proven by a test.
- Payment status changes only through the state machine.
- Gateways (Razorpay, Stripe) in test mode only.

## Front-end design direction
- Minimal, real-product look in the spirit of Paytm for Business: light-first, white cards with thin borders, navy text, one cyan accent used sparingly, Inter, no gradients, glows or decorative effects in the app chrome. Banner creatives are the exception: home covers and strips are illustrated images, made as artwork without text with the type set afterwards. Dark mode supported.
- Design screens in Figma first, then build them to match.
- One design-token file per app (colours, spacing, radii, type scale) that every component reads. No hard-coded colours in screens.
- Shared component kit before screens: Button, Card, Input, AmountText, Avatar, Badge, Sheet, ListItem, EmptyState, Skeleton, Toast.
- Every screen handles loading, empty and error states.

## Front-end structure
```
src/
├── app/          (routes only, thin)
├── components/ui (design-system components)
├── features/     (one folder per feature: components, hooks, api)
├── lib/          (api client, query client, formatters)
└── theme/        (tokens)
```

## Definition of done for each step
- Builds cleanly; tests for the step pass.
- Backend money logic has tests, including concurrency and idempotency.
- Screens checked in the browser or simulator, with a screenshot.
- Diagrams in `docs/architecture/` updated for what the step changed: system design, data model, ledger, state machines, and a flow diagram for every new or changed flow. Written in Mermaid, rendered once to check they parse.
- Committed in small commits and pushed.
