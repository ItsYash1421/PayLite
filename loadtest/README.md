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
