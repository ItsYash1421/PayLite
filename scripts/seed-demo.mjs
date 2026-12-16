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
const MERCHANT_KYC = {
  legalName: "Brew & Bytes Cafe",
  businessType: "PROPRIETORSHIP",
  category: "FOOD_AND_BEVERAGES",
  city: "Bengaluru",
  pan: "ABCPM1234K",
  gstin: "29ABCPM1234K1Z5",
  accountHolder: "Aarav Mehta",
  accountNumber: "50100234814821",
  ifsc: "HDFC0001234",
};
const APPLICANTS = [
  {
    user: { email: "demo-chaipoint@genzpay.test", fullName: "Rohit Verma", businessName: "Chai Point Koramangala" },
    kyc: { businessType: "PROPRIETORSHIP", category: "FOOD_AND_BEVERAGES", city: "Bengaluru", pan: "ABCPV5678L",
      gstin: "29ABCPV5678L1Z2", accountHolder: "Rohit Verma", accountNumber: "002301559034", ifsc: "ICIC0004321" },
  },
  {
    user: { email: "demo-freshbasket@genzpay.test", fullName: "Sana Qureshi", businessName: "Fresh Basket Mart" },
    kyc: { businessType: "PRIVATE_LIMITED", category: "RETAIL", city: "Pune", pan: "AAFCF4321Q",
      accountHolder: "Fresh Basket Mart", accountNumber: "917020045512", ifsc: "UTIB0000123" },
  },
  {
    user: { email: "demo-pixelprint@genzpay.test", fullName: "Kunal Joshi", businessName: "Pixel Print Studio" },
    kyc: { businessType: "PARTNERSHIP", category: "SERVICES", city: "Mumbai", pan: "AAPPJ7788M",
      accountHolder: "Kunal Joshi", accountNumber: "38110022776", ifsc: "SBIN0001122" },
  },
];
const CUSTOMER_PIN = "2580";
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
  return payment.id;
}

async function ensurePin(token) {
  const pin = await call("GET", "/api/v1/wallet/pin", { token });
  if (pin.json.set) return;
  const created = await call("POST", "/api/v1/wallet/pin", { token, body: { pin: CUSTOMER_PIN } });
  if (created.status !== 200) throw new Error(`Could not set a PIN: ${JSON.stringify(created.json)}`);
}

async function pay(token, merchantId, [description, amountPaise], jitter = true) {
  const amount = jitter ? amountPaise + Math.round((Math.random() - 0.5) * amountPaise * 0.2) : amountPaise;
  const { status, json } = await call("POST", "/api/v1/payments", {
    token,
    body: { merchantId, amountPaise: amount, description, pin: CUSTOMER_PIN },
  });
  if (status !== 201) throw new Error(`Payment was rejected: ${JSON.stringify(json)}`);
  return json;
}

function pick(items) {
  return items[Math.floor(Math.random() * items.length)];
}

function psql(sql) {
  execFileSync("docker", ["exec", "-i", DB_CONTAINER, "psql", "-U", "paylite", "-d", "paylite", "-v", "ON_ERROR_STOP=1"], {
    input: sql,
    stdio: ["pipe", "ignore", "inherit"],
  });
}

async function adminSession({ GENZPAY_ADMIN_EMAIL: email, GENZPAY_ADMIN_PASSWORD: password }) {
  if (!email || !password) throw new Error("Set GENZPAY_ADMIN_EMAIL and GENZPAY_ADMIN_PASSWORD in .env first");
  const login = await call("POST", "/api/v1/auth/login", { body: { email, password } });
  if (login.status !== 200) throw new Error("Could not sign in the platform admin; restart the backend after editing .env");
  return login.json.accessToken;
}

async function submitKyc(token, kyc) {
  const profile = (await call("GET", "/api/v1/merchant/profile", { token })).json;
  if (profile.status !== "PENDING_KYC" && profile.status !== "REJECTED") return profile;
  const submitted = await call("POST", "/api/v1/merchant/kyc", { token, body: kyc });
  if (submitted.status !== 200) throw new Error(`KYC was rejected: ${JSON.stringify(submitted.json)}`);
  return submitted.json;
}

async function ensureActive(merchant, adminToken) {
  const profile = await submitKyc(merchant.accessToken, MERCHANT_KYC);
  if (profile.status === "UNDER_REVIEW") {
    await call("POST", `/api/v1/admin/merchants/${profile.id}/approve`, { token: adminToken });
  }
  if (profile.status === "ACTIVE" && !profile.kyc) {
    const k = MERCHANT_KYC;
    psql(`insert into merchant_kyc (merchant_id, legal_name, business_type, category, city, pan, gstin,
            account_holder, account_last4, ifsc)
          values ('${profile.id}', '${k.legalName}', '${k.businessType}', '${k.category}', '${k.city}', '${k.pan}',
            '${k.gstin}', '${k.accountHolder}', '${k.accountNumber.slice(-4)}', '${k.ifsc}')
          on conflict (merchant_id) do nothing;
          update merchants set handle = 'brewbytescafe4821' where id = '${profile.id}' and handle like 'merchant%';`);
  }
}

async function seedReviewQueue(password) {
  for (const { user, kyc } of APPLICANTS) {
    const auth = await signupOrLogin({ ...user, password }, "MERCHANT");
    await submitKyc(auth.accessToken, { legalName: user.businessName, ...kyc });
  }
}

function backdate(ages) {
  const values = ages.map(([id, minutes]) => `('${id}'::uuid, ${minutes})`).join(",");
  const sql = `
    begin;
    set local session_replication_role = replica;
    create temp table shift on commit drop as
      select v.id, v.minutes from (values ${values}) as v(id, minutes)
      join payments on payments.id = v.id;
    create temp table moved_journals on commit drop as
      select journal_entries.id, shift.minutes from journal_entries
      join shift on journal_entries.reference = 'payment:' || shift.id
      union all
      select journal_entries.id, shift.minutes from journal_entries
      join refunds on journal_entries.reference = 'refund:' || refunds.id
      join shift on refunds.payment_id = shift.id;
    update payments set created_at = created_at - make_interval(mins => shift.minutes),
                        updated_at = updated_at - make_interval(mins => shift.minutes)
    from shift where payments.id = shift.id;
    update payment_events set created_at = payment_events.created_at - make_interval(mins => shift.minutes)
    from shift where payment_events.payment_id = shift.id;
    update refunds set created_at = refunds.created_at - make_interval(mins => shift.minutes)
    from shift where refunds.payment_id = shift.id;
    update journal_entries set created_at = journal_entries.created_at - make_interval(mins => moved_journals.minutes)
    from moved_journals where journal_entries.id = moved_journals.id;
    update postings set created_at = postings.created_at - make_interval(mins => moved_journals.minutes)
    from moved_journals where postings.journal_id = moved_journals.id;
    commit;`;
  psql(sql);
}

async function main() {
  const settings = env();
  const keySecret = settings.RAZORPAY_KEY_SECRET;
  const adminToken = await adminSession(settings);
  const merchant = await signupOrLogin(MERCHANT, "MERCHANT");
  await ensureActive(merchant, adminToken);
  await seedReviewQueue(MERCHANT.password);
  const merchantId = merchant.user.merchantId;
  const alreadySeeded = (await call("GET", "/api/v1/merchant/payments?size=1", { token: merchant.accessToken })).json
    .totalItems;

  const customers = [];
  const topUps = [];
  for (const [index, fullName] of CUSTOMER_NAMES.entries()) {
    const auth = await signupOrLogin(
      { email: `demo-customer-${index + 1}@genzpay.test`, password: MERCHANT.password, fullName },
      "CUSTOMER",
    );
    topUps.push(await topUp(auth.accessToken, 500_000, keySecret));
    await ensurePin(auth.accessToken);
    customers.push(auth.accessToken);
  }

  if (alreadySeeded === 0) {
    const ages = topUps.map((id) => [id, (SPREAD_DAYS + 1) * 24 * 60]);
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
    backdate(ages);
    await call("POST", "/api/v1/merchant/payouts", { token: merchant.accessToken, body: { amountPaise: 500_000 } });
    console.log(`Seeded ${ages.length - topUps.length} payments over ${SPREAD_DAYS} days.`);
  } else {
    console.log(`Merchant already has ${alreadySeeded} payments; topped up demo wallets only.`);
  }
  console.log(`Sign in at http://localhost:3000 as ${MERCHANT.email} (password in scripts/seed-demo.mjs).`);
  console.log("Sign in as the platform admin with GENZPAY_ADMIN_EMAIL from .env to review the three applications.");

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
