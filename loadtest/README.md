# Load test

`payments.js` is a k6 test that pushes 10,000 wallet payments through the real API and then checks the ledger kept every paisa.

1. **Setup:** signs up one merchant, submits KYC and approves it as admin, then signs up 100 customers, sets their PINs and tops each up with ₹6,000 through the simulated gateway.
2. **Load:** 50 virtual users share 10,000 payments of ₹1 to ₹30, each with its own `Idempotency-Key`, spread across the customers so many payments hit the same wallet at once.
3. **Teardown:** adds up what the customers' wallets lost and compares it with the merchant's volume. If they differ by one paisa the run fails.

Thresholds: fewer than 0.1% failed payments, p95 under 500 ms, p99 under 1 s.

## Run

Start the backend with the simulated gateway, then:

```bash
GATEWAY_PROVIDER=simulated ./mvnw spring-boot:run
```

```bash
./loadtest/run.sh
```

`run.sh` reads `GENZPAY_ADMIN_EMAIL`, `GENZPAY_ADMIN_PASSWORD` and `RAZORPAY_KEY_SECRET` from the repo's `.env`. Change the size with `PAYMENTS`, `CUSTOMERS` and `VUS`, for example `PAYMENTS=1000 ./loadtest/run.sh`. The summary is written to `loadtest/results/summary.json`.

## Results

Run on 16 December 2026 on an Apple M-series laptop (4 performance and 6 efficiency cores) that was also running Postgres, Redis, k6, an Android emulator and an iOS simulator. 50 virtual users, 100 customers, one merchant.

| Measure | First run | PIN hashing fixed | Payment path trimmed |
| --- | --- | --- | --- |
| Payments succeeded | 10,000 of 10,000 | 10,000 of 10,000 | 10,000 of 10,000 |
| Money check, paise spent and received | 15,424,363 | 15,477,914 | 15,601,332 |
| Throughput | 92 a second | 362 a second | 429 a second |
| Median | 420 ms | 87 ms | 67 ms |
| p95 | 950 ms | 168 ms | 107 ms |
| p99 | 1.24 s | 224 ms | 134 ms |
| Thresholds | latency missed | all passed | all passed |

**First run.** The ledger stayed exact but the latency targets were missed. Every payment checked the customer's PIN with BCrypt, about 70 ms of CPU each, so at 92 payments a second the PIN checks alone kept about six cores busy. A slow hash also protects a 4-digit PIN poorly: a stolen database lets anyone try all 10,000 values.

**PIN hashing fixed.** PINs became an HMAC-SHA256 keyed with a server-side pepper, useless without the pepper and checked in microseconds ([how PINs are stored](../docs/architecture/flows/wallet-payment.md#how-the-pin-is-stored)).

**Payment path trimmed.** Against Neon across a network, each SQL round trip shows, so the statements per payment were counted from the Postgres log: 52. The flag, merchant, PIN and account checks now share one setup transaction instead of seven; the ledger's postings are inserted in one JDBC batch; an idempotency key is claimed with one upsert instead of a delete and an insert; and new webhook records no longer cost a select before the insert. A payment is now about 30 statements in two transactions ([wallet payment flow](../docs/architecture/flows/wallet-payment.md)).
