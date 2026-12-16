# GenzPay backend

Spring Boot payments service: auth, accounts, a double-entry ledger, payments, refunds and gateway webhooks.

## Requirements

- Java 17 (point `JAVA_HOME` at a JDK 17)
- Docker (local Postgres and Redis, and Testcontainers for tests)

Maven comes with the wrapper (`./mvnw`).

## Run

From the repository root, start Postgres (port 5433) and Redis (port 6380):

```bash
cp .env.example .env
docker compose --env-file .env -f infra/docker-compose.yml up -d
```

Then start the service from `backend/`:

```bash
./mvnw spring-boot:run
```

The service reads `../.env` (or `./.env`) and real environment variables, which win. Flyway applies the migrations on start. Health check: `GET http://localhost:8080/actuator/health`.

| Variable | Used for |
| --- | --- |
| `DATABASE_URL`, `POSTGRES_USER`, `POSTGRES_PASSWORD` | Postgres connection |
| `REDIS_URL` | Redis connection |
| `JWT_SECRET` | HS256 signing key, at least 32 characters |
| `JWT_TTL` | Token lifetime, default `60m` |
| `PORT` | HTTP port, default `8080` |
| `GATEWAY_PROVIDER` | `simulated` (default, no network) or `razorpay` |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | Razorpay test-mode key; the service refuses to start in `razorpay` mode unless the id starts with `rzp_test_` |
| `RAZORPAY_WEBHOOK_SECRET` | Secret that signs incoming webhooks (used in both modes) |

## Try it

```bash
curl -s -X POST localhost:8080/api/v1/auth/signup \
  -H 'Content-Type: application/json' -H "Idempotency-Key: $(uuidgen)" \
  -d '{"email":"riya@genzpay.dev","password":"secret123","fullName":"Riya Sharma"}'
```

```bash
TOKEN=$(curl -s -X POST localhost:8080/api/v1/auth/login -H 'Content-Type: application/json' \
  -d '{"email":"riya@genzpay.dev","password":"secret123"}' | jq -r .accessToken)
```

```bash
curl -s localhost:8080/api/v1/wallet -H "Authorization: Bearer $TOKEN"
```

A merchant signs up with `"type":"MERCHANT","businessName":"Chai Point"` and gets a settlement account instead of a wallet.

Add ₹1,000 to the wallet. This creates a gateway order:

```bash
ORDER=$(curl -s -X POST localhost:8080/api/v1/wallet/top-ups -H 'Content-Type: application/json' \
  -H "Idempotency-Key: $(uuidgen)" -H "Authorization: Bearer $TOKEN" \
  -d '{"amountPaise":100000}' | jq -r .checkout.orderId)
```

In `simulated` mode nothing calls out, so play the gateway yourself. Send a `payment.captured` webhook signed with `RAZORPAY_WEBHOOK_SECRET` (`xxx` in `.env.example`):

```bash
BODY="{\"event\":\"payment.captured\",\"payload\":{\"payment\":{\"entity\":{\"id\":\"pay_local1\",\"amount\":100000,\"order_id\":\"$ORDER\"}}}}"
curl -s -X POST localhost:8080/api/v1/webhooks/razorpay -H 'Content-Type: application/json' \
  -H "X-Razorpay-Signature: $(printf '%s' "$BODY" | openssl dgst -sha256 -hmac xxx | awk '{print $NF}')" \
  -H "X-Razorpay-Event-Id: evt_$(uuidgen)" -d "$BODY"
```

Pay a merchant from the wallet, using the `merchantId` from the merchant's signup:

```bash
curl -s -X POST localhost:8080/api/v1/payments -H 'Content-Type: application/json' \
  -H "Idempotency-Key: $(uuidgen)" -H "Authorization: Bearer $TOKEN" \
  -d '{"merchantId":"<merchant id>","amountPaise":25000,"description":"Chai x5"}'
```

### With real Razorpay test keys

1. In `.env` set `GATEWAY_PROVIDER=razorpay`, your `rzp_test_` key id and key secret, and any long random `RAZORPAY_WEBHOOK_SECRET`.
2. Start the service. A top-up now returns a real order id; open Razorpay Checkout with that `orderId` and `keyId`.
3. In test mode, pay with Netbanking: pick a bank, then click **Success** on Razorpay's test bank page. The test-mode UPI QR cannot be paid from real UPI apps.
4. Post the checkout handler result (`razorpay_order_id`, `razorpay_payment_id`, `razorpay_signature`) to `/api/v1/wallet/top-ups/{id}/confirm`.
5. To receive webhooks, expose the service on your fixed ngrok dev domain (set `NGROK_DOMAIN` in `.env`):

   ```bash
   ngrok http 8080 --url "https://$NGROK_DOMAIN"
   ```

   In the Razorpay dashboard, in **Test Mode**, go to Account & Settings → Webhooks. Add `https://<NGROK_DOMAIN>/api/v1/webhooks/razorpay` with the exact `RAZORPAY_WEBHOOK_SECRET` from `.env` (not the API key secret), and the events `payment.captured` and `payment.failed`.
6. Webhooks with a wrong secret are answered with 400, and Razorpay retries them with growing gaps. Other events (`payment.authorized`, `order.paid`) are stored and acknowledged as `IGNORED`.

## Endpoints

| Method | Path | Who | Notes |
| --- | --- | --- | --- |
| POST | `/api/v1/auth/signup` | anyone | Needs `Idempotency-Key`. Customer gets a wallet; merchant gets a merchant and settlement account |
| POST | `/api/v1/auth/login` | anyone | Returns a bearer token |
| GET | `/api/v1/auth/me` | signed in | Profile from the token's user |
| GET | `/api/v1/wallet` | `CUSTOMER` | Wallet balance in paise and as `₹1,00,000.00` |
| POST | `/api/v1/wallet/top-ups` | `CUSTOMER` | Creates a `PENDING` top-up and a gateway order; returns checkout details |
| POST | `/api/v1/wallet/top-ups/{id}/confirm` | `CUSTOMER` | Razorpay checkout handler result (`razorpayOrderId`, `razorpayPaymentId`, `razorpaySignature`) |
| POST | `/api/v1/payments` | `CUSTOMER` | Pays a merchant from the wallet; `SUCCEEDED`, or `FAILED` with `INSUFFICIENT_FUNDS` |
| GET | `/api/v1/payments`, `/api/v1/payments/{id}` | `CUSTOMER` | Own payments and top-ups, newest first (`page`, `size`); detail has the timeline |
| GET | `/api/v1/merchant/payments` | merchant roles | Merchant's payments, optional `status` filter, paged |
| GET | `/api/v1/merchant/payments/{id}` | merchant roles | Payment, timeline and refunds |
| POST | `/api/v1/merchant/payments/{id}/refunds` | `MERCHANT_ADMIN` | Full or partial refund back to the customer's wallet |
| GET | `/api/v1/merchant/balance` | merchant roles | Settlement balance |
| GET | `/api/v1/merchant/overview?days=14` | merchant roles | Volume, success rate, refunds, fees and net for the last 1–90 days, plus a zero-filled daily series bucketed in IST |
| GET | `/api/v1/merchant/events` | merchant roles | Server-sent events: `ready` on connect, then `payment` whenever one of the merchant's payments changes; `:ping` every 20 s |
| POST | `/api/v1/webhooks/razorpay` | gateway | HMAC-checked with `X-Razorpay-Signature`; no `Idempotency-Key` (deduped by `X-Razorpay-Event-Id`) |

Every error has one shape:

```json
{"timestamp":"…","status":422,"code":"INSUFFICIENT_FUNDS","message":"Insufficient balance","path":"/api/…","fieldErrors":[…]}
```

## Test

```bash
./mvnw verify
```

`verify` runs unit tests (`*Test`, Surefire) and Testcontainers integration tests (`*IT`, Failsafe) against throwaway Postgres 16 and Redis 7 containers, so Docker must be running.

| Test | Proves |
| --- | --- |
| `MoneyTest` | Paise arithmetic, overflow rejection, Indian digit grouping |
| `JournalDraftTest`, `AccountTypeTest` | Journals must balance, have 2+ lines, positive amounts, one line per account; debit/credit sign rules |
| `JwtServiceTest` | Tokens round-trip; expired, foreign-key and garbage tokens are rejected |
| `AuthFlowIT` | Signup → login → wallet, roles, duplicate email, field errors, 401/403 bodies |
| `IdempotencyIT` | Replay returns the first response, key reuse with another body is 422, missing key is 400, 20 parallel retries create one user |
| `LedgerIT` | 100 parallel spends on a ₹1,000 wallet never overdraw it and the ledger sums to zero; the database itself rejects unbalanced or edited postings |
| `PaymentStatusTest`, `PaymentTest` | Every allowed and forbidden status transition; timeline events; refund limits; fee reversal shares |
| `PaymentPolicyTest` | 2% fee rounded down to the paisa; amount limits |
| `RazorpaySignaturesTest`, `RazorpayGatewayTest` | Checkout and webhook HMACs against `openssl` vectors; order request shape, basic auth and error mapping |
| `TopUpIT` | Webhook credits once (repeat, new event id, 12 parallel deliveries); bad signature changes nothing; checkout confirm; failure then late capture; wrong amount not credited |
| `WalletPaymentIT` | Payment splits into merchant and fee; low balance gives a `FAILED` payment; merchant list, filter, timeline; role checks |
| `RefundIT` | Partial then full refund returns everything; over-refund 422; failed payment 409; 10 parallel refunds of ₹30 on ₹100 let exactly 3 through |

## Design notes

### Package layout

`com.genzpay.<feature>.{api, service, domain, repository}` for `auth`, `account`, `ledger`, `payment` and `webhook`, plus `common` (errors, money, security, idempotency, pagination, config). `payment.gateway` holds the gateway adapters.

### Money

`Money` wraps a `long` of paise. Arithmetic uses `Math.*Exact`, so overflow throws instead of wrapping.

### Ledger

- Every movement is a `journal_entries` row with `postings` whose signed amounts sum to zero (debit positive, credit negative).
- An account's balance is the sum of its postings, read through its normal side. Wallets, settlement and fees are credit-normal; gateway clearing is debit-normal.
- No balance column exists.
- Postgres backs this up with a deferred constraint trigger that rejects an unbalanced journal at commit, and with triggers that make both tables append-only.

### No overdraft under concurrency

- Before posting, the ledger takes a `SELECT … FOR UPDATE` row lock on each account whose balance the journal would reduce and that may not go negative (wallets, settlement).
- Locks are taken in account-id order, so two journals cannot deadlock.
- Credits and system accounts are not locked, so top-ups never queue behind spends.

### Idempotency

- A servlet filter runs after authentication on every `POST/PUT/PATCH/DELETE` under `/api/` (login is exempt).
- It claims `(user, Idempotency-Key)` in the `idempotency_keys` table with `insert … on conflict do nothing`.
- It fingerprints the method, path and body with SHA-256, stores the first response (status below 500) and replays it with `Idempotent-Replayed: true`.
- A different body with the same key gets 422.
- A duplicate that arrives while the first is still running gets 409.
- Keys expire after 24 hours.

### Payments

**Status changes.** A payment's status moves only through `PaymentStatus`, the state machine:

| From | Can move to |
| --- | --- |
| `CREATED` | `PENDING`, `SUCCEEDED`, `FAILED` |
| `PENDING` | `SUCCEEDED`, `FAILED` |
| `FAILED` | `SUCCEEDED` (a late gateway capture) |
| `SUCCEEDED`, `PARTIALLY_REFUNDED` | `PARTIALLY_REFUNDED`, `REFUNDED` |
| `REFUNDED` | nothing |

Every change, and every note such as an amount mismatch, is added to `payment_events`. That table is the timeline the dashboard shows.

**Top-ups.**
- A top-up creates a gateway order and waits as `PENDING`.
- The wallet is credited (debit gateway clearing, credit wallet) only when a signed `payment.captured` webhook arrives, or when a checkout result is confirmed.
- Confirm checks the checkout signature, then asks Razorpay for the payment. It captures the payment if it is only `authorized`, and credits only a `captured` payment on the same order. A payment left uncaptured would otherwise be refunded by Razorpay automatically.
- Both paths lock the payment row and skip payments that are already `SUCCEEDED`. Journal reference `payment:<id>` is unique, so a top-up can never be credited twice.

**Wallet payments.**
- A wallet payment debits the wallet and credits the merchant's settlement with the amount less the fee. The fee (2%, `genzpay.payments.merchant-fee-bps`) goes to the fees account.
- If the wallet is short, the payment is kept as `FAILED` with `INSUFFICIENT_FUNDS`, so it still appears in history.

**Refunds.**
- Refunds lock the payment row, so parallel refunds cannot exceed the amount.
- Money flows back from settlement to the wallet, and the matching share of the fee comes back from the fees account. The last refund takes the remainder, so a full refund returns the whole fee.

**Webhooks.**
- Webhooks are verified with HMAC-SHA256 over the raw body.
- Each one is stored in `gateway_events` keyed by the Razorpay event id (insert on conflict do nothing) and applied in the same transaction.
- A failure rolls everything back, so Razorpay's retry gets another go.

**Gateway modes.** `simulated` makes order ids locally. `razorpay` calls `POST /v1/orders` with test keys; live keys are refused at startup.

### Live events

- `Payment` carries a JPA entity listener. Whenever a merchant payment is inserted or updated, it publishes a `PaymentChanged` event.
- After the transaction commits (never before), `MerchantEventRelay` sends the event to the Redis channel `genzpay:merchant-events`.
- Every instance subscribes to that channel and pushes the event to its own open SSE connections for that merchant. A change made on one instance reaches dashboards connected to any instance.
- A Redis outage only drops live updates. Payments still commit, and the dashboard refetches when it reconnects.
- Open streams close when the app shuts down, so graceful shutdown doesn't wait 30 s for them.
