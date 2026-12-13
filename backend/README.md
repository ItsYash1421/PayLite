# GenzPay backend

Spring Boot payments service: auth, accounts and a double-entry ledger.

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

## Endpoints

| Method | Path | Who | Notes |
| --- | --- | --- | --- |
| POST | `/api/v1/auth/signup` | anyone | Needs `Idempotency-Key`. Customer gets a wallet; merchant gets a merchant and settlement account |
| POST | `/api/v1/auth/login` | anyone | Returns a bearer token |
| GET | `/api/v1/auth/me` | signed in | Profile from the token's user |
| GET | `/api/v1/wallet` | `CUSTOMER` | Wallet balance in paise and as `₹1,00,000.00` |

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

## Design notes

### Package layout

`com.genzpay.<feature>.{api, service, domain, repository}` for `auth`, `account` and `ledger`, plus `common` (errors, money, security, idempotency, config).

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
