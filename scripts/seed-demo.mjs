import { execFileSync } from "node:child_process";
import { createHmac, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";

const API = process.env.GENZPAY_API_URL ?? "http://localhost:8080";
const DB_CONTAINER = process.env.GENZPAY_DB_CONTAINER ?? "paylite-postgres-1";
const MERCHANT = {
  email: "demo-merchant@genzpay.test",
  password: "genzpay-demo-1",
  fullName: "Aarav Mehta",
  businessName: "Brew & Bytes Cafe",
};
const CUSTOMER_NAMES = ["Isha Rao", "Kabir Shah", "Meera Iyer", "Rohan Das", "Zoya Khan", "Dev Patel"];
const MENU = [
  ["Cold coffee", 18_000],
  ["Masala chai", 4_500],
  ["Paneer wrap", 22_000],
  ["Avocado toast", 34_900],
  ["Brownie", 12_000],
  ["Iced matcha", 26_000],
  ["Cheese maggi", 15_000],
  ["Team lunch", 189_000],
  ["Filter coffee", 6_000],
];
const SPREAD_DAYS = 14;
const LIVE = process.argv.includes("--live");

function env() {
  const file = new URL("../.env", import.meta.url);
  return Object.fromEntries(
    readFileSync(file, "utf8")
      .split("\n")
      .filter((line) => line.includes("=") && !line.startsWith("#"))
      .map((line) => [line.slice(0, line.indexOf("=")), line.slice(line.indexOf("=") + 1).trim()]),
  );
}

async function call(method, path, { token, body } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (method === "POST") headers["Idempotency-Key"] = randomUUID();
  const response = await fetch(API + path, { method, headers, body: body && JSON.stringify(body) });
  const json = await response.json().catch(() => ({}));
  return { status: response.status, json };
}

async function signupOrLogin(user, type) {
  const signup = await call("POST", "/api/v1/auth/signup", { body: { ...user, type } });
  if (signup.status === 201) return signup.json;
  const login = await call("POST", "/api/v1/auth/login", { body: { email: user.email, password: user.password } });
  if (login.status !== 200) throw new Error(`Could not sign in ${user.email}: ${JSON.stringify(login.json)}`);
  return login.json;
}

async function topUp(token, amountPaise, keySecret) {
  const started = await call("POST", "/api/v1/wallet/top-ups", { token, body: { amountPaise } });
  const { payment, checkout } = started.json;
  if (checkout.provider !== "simulated") {
    throw new Error("Seeding needs the simulated gateway: start the backend with GATEWAY_PROVIDER=simulated");
  }
  const gatewayPaymentId = `pay_demo_${randomUUID().slice(0, 12)}`;
  const signature = createHmac("sha256", keySecret).update(`${checkout.orderId}|${gatewayPaymentId}`).digest("hex");
  const confirmed = await call("POST", `/api/v1/wallet/top-ups/${payment.id}/confirm`, {
    token,
    body: { razorpayOrderId: checkout.orderId, razorpayPaymentId: gatewayPaymentId, razorpaySignature: signature },
  });
  if (confirmed.json.status !== "SUCCEEDED") throw new Error(`Top-up failed: ${JSON.stringify(confirmed.json)}`);
}

async function pay(token, merchantId, [description, amountPaise], jitter = true) {
  const amount = jitter ? amountPaise + Math.round((Math.random() - 0.5) * amountPaise * 0.2) : amountPaise;
  const { status, json } = await call("POST", "/api/v1/payments", {
    token,
    body: { merchantId, amountPaise: amount, description },
  });
  if (status !== 201) throw new Error(`Payment was rejected: ${JSON.stringify(json)}`);
  return json;
}

function pick(items) {
  return items[Math.floor(Math.random() * items.length)];
}

function backdate(merchantId, ages) {
  const values = ages.map(([id, minutes]) => `('${id}'::uuid, ${minutes})`).join(",");
  const sql = `
    with shift(id, minutes) as (values ${values})
    , p as (update payments set created_at = created_at - make_interval(mins => shift.minutes),
                                updated_at = updated_at - make_interval(mins => shift.minutes)
            from shift where payments.id = shift.id and payments.merchant_id = '${merchantId}' returning payments.id)
    , e as (update payment_events set created_at = payment_events.created_at - make_interval(mins => shift.minutes)
            from shift where payment_events.payment_id = shift.id returning 1)
    update refunds set created_at = refunds.created_at - make_interval(mins => shift.minutes)
    from shift where refunds.payment_id = shift.id;`;
  execFileSync("docker", ["exec", "-i", DB_CONTAINER, "psql", "-U", "paylite", "-d", "paylite", "-v", "ON_ERROR_STOP=1"], {
    input: sql,
    stdio: ["pipe", "ignore", "inherit"],
  });
}

async function main() {
  const { RAZORPAY_KEY_SECRET: keySecret } = env();
  const merchant = await signupOrLogin(MERCHANT, "MERCHANT");
  const merchantId = merchant.user.merchantId;
  const alreadySeeded = (await call("GET", "/api/v1/merchant/payments?size=1", { token: merchant.accessToken })).json
    .totalItems;

  const customers = [];
  for (const [index, fullName] of CUSTOMER_NAMES.entries()) {
    const auth = await signupOrLogin(
      { email: `demo-customer-${index + 1}@genzpay.test`, password: MERCHANT.password, fullName },
      "CUSTOMER",
    );
    await topUp(auth.accessToken, 500_000, keySecret);
    customers.push(auth.accessToken);
  }

  if (alreadySeeded === 0) {
    const ages = [];
    for (let i = 0; i < 42; i++) {
      const payment = await pay(pick(customers), merchantId, pick(MENU));
      const day = Math.floor(Math.pow(Math.random(), 0.8) * SPREAD_DAYS);
      ages.push([payment.id, day * 24 * 60 + Math.floor(Math.random() * 600)]);
    }
    const refundable = ages.slice(0, 4).map(([id]) => id);
    await call("POST", `/api/v1/merchant/payments/${refundable[0]}/refunds`, {
      token: merchant.accessToken,
      body: { amountPaise: 2_000, reason: "Extra shot missed" },
    });
    const full = (await call("GET", `/api/v1/merchant/payments/${refundable[1]}`, { token: merchant.accessToken })).json
      .payment;
    await call("POST", `/api/v1/merchant/payments/${refundable[1]}/refunds`, {
      token: merchant.accessToken,
      body: { amountPaise: full.amountPaise, reason: "Order cancelled" },
    });
    const failed = await pay(customers[0], merchantId, ["Office party catering", 2_500_000], false);
    ages.push([failed.id, 3 * 24 * 60]);
    backdate(merchantId, ages);
    console.log(`Seeded ${ages.length} payments over ${SPREAD_DAYS} days.`);
  } else {
    console.log(`Merchant already has ${alreadySeeded} payments; topped up demo wallets only.`);
  }
  console.log(`Sign in at http://localhost:3000 as ${MERCHANT.email} (password in scripts/seed-demo.mjs).`);

  if (LIVE) {
    console.log("Live mode: a demo customer pays every few seconds. Ctrl+C to stop.");
    for (;;) {
      await new Promise((resolve) => setTimeout(resolve, 3_000 + Math.random() * 5_000));
      const payment = await pay(pick(customers), merchantId, pick(MENU.slice(0, 7)));
      console.log(`  ${payment.status} ${payment.amountDisplay} ${payment.description}`);
    }
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
