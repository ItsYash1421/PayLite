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

| Measure | First run (BCrypt PINs) | Final run (peppered HMAC PINs) |
| --- | --- | --- |
| Payments succeeded | 10,000 of 10,000 | 10,000 of 10,000 |
| Money check | 15,424,363 paise spent and received | 15,477,914 paise spent and received |
| Throughput | 92 payments a second | 362 payments a second |
| Median | 420 ms | 87 ms |
| p95 | 950 ms | 168 ms |
| p99 | 1.24 s | 224 ms |
| Thresholds | latency missed | all passed |

The first run kept the ledger exact but missed the latency targets. Every payment checked the customer's PIN with BCrypt, about 70 ms of CPU each, so at 92 payments a second the PIN checks alone kept about six cores busy. A slow hash also protects a 4-digit PIN poorly: a stolen database lets anyone try all 10,000 values. PINs are now an HMAC-SHA256 keyed with a server-side pepper, which is useless without the pepper and takes microseconds ([how PINs are stored](../docs/architecture/flows/wallet-payment.md#how-the-pin-is-stored)). The same test then ran four times faster with every threshold met.
