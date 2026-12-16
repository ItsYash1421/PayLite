import { check, fail } from 'k6';
import crypto from 'k6/crypto';
import http from 'k6/http';
import { Counter } from 'k6/metrics';

const API = `${__ENV.GENZPAY_API_URL || 'http://localhost:8080'}/api/v1`;
const PAYMENTS = Number(__ENV.PAYMENTS || 10000);
const CUSTOMERS = Number(__ENV.CUSTOMERS || 100);
const VUS = Number(__ENV.VUS || 50);
const FUNDING_PAISE = 600000;
const MIN_PAYMENT_PAISE = 100;
const MAX_PAYMENT_PAISE = 3000;
const PIN = '2580';

const paidPaise = new Counter('paid_paise');

export const options = {
  scenarios: {
    payments: { executor: 'shared-iterations', vus: VUS, iterations: PAYMENTS, maxDuration: '15m' },
  },
  thresholds: {
    'http_req_failed{name:pay}': ['rate<0.001'],
    'http_req_duration{name:pay}': ['p(95)<500', 'p(99)<1000'],
    checks: ['rate>0.999'],
  },
  setupTimeout: '5m',
  teardownTimeout: '2m',
};

let keysMade = 0;

function key() {
  keysMade += 1;
  return crypto.sha256(`${keysMade}-${Date.now()}-${crypto.hexEncode(crypto.randomBytes(16))}`, 'hex').slice(0, 32);
}

function call(method, path, { token, body, name } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (method === 'POST' && path !== '/auth/login') {
    headers['Idempotency-Key'] = key();
  }
  const response = http.request(method, API + path, body === undefined ? null : JSON.stringify(body), {
    headers,
    tags: { name: name || path },
  });
  return response;
}

function required(response, what) {
  if (response.status >= 300) {
    fail(`${what} answered ${response.status}: ${response.body}`);
  }
  return response.json();
}

function signup(type, suffix) {
  const email = `load-${type.toLowerCase()}-${suffix}@genzpay.test`;
  const auth = required(
    call('POST', '/auth/signup', {
      body: { email, password: `Load-${suffix}-pass`, fullName: 'Load Tester', businessName: `Load Shop ${suffix}`, type },
    }),
    `signup ${type}`,
  );
  return { token: auth.accessToken, merchantId: auth.user.merchantId };
}

function createMerchant(run) {
  const merchant = signup('MERCHANT', `${run}-shop`);
  required(
    call('POST', '/merchant/kyc', {
      token: merchant.token,
      body: {
        legalName: 'Load Test Shop',
        businessType: 'PROPRIETORSHIP',
        category: 'FOOD_AND_BEVERAGES',
        city: 'Pune',
        pan: 'ABCPK1234L',
        accountHolder: 'Load Tester',
        accountNumber: '500100123456',
        ifsc: 'HDFC0001234',
      },
    }),
    'merchant KYC',
  );
  const admin = required(
    call('POST', '/auth/login', { body: { email: __ENV.GENZPAY_ADMIN_EMAIL, password: __ENV.GENZPAY_ADMIN_PASSWORD } }),
    'admin login',
  );
  required(call('POST', `/admin/merchants/${merchant.merchantId}/approve`, { token: admin.accessToken }), 'approve');
  return merchant;
}

function createFundedCustomer(run, index) {
  const customer = signup('CUSTOMER', `${run}-${index}`);
  required(call('POST', '/wallet/pin', { token: customer.token, body: { pin: PIN } }), 'set PIN');
  const started = required(
    call('POST', '/wallet/top-ups', { token: customer.token, body: { amountPaise: FUNDING_PAISE } }),
    'start top-up',
  );
  if (started.checkout.provider !== 'simulated') {
    fail('Run the backend with GATEWAY_PROVIDER=simulated for the load test');
  }
  const gatewayPaymentId = `pay_load_${key().slice(0, 14)}`;
  required(
    call('POST', `/wallet/top-ups/${started.payment.id}/confirm`, {
      token: customer.token,
      body: {
        razorpayOrderId: started.checkout.orderId,
        razorpayPaymentId: gatewayPaymentId,
        razorpaySignature: crypto.hmac(
          'sha256',
          __ENV.RAZORPAY_KEY_SECRET,
          `${started.checkout.orderId}|${gatewayPaymentId}`,
          'hex',
        ),
      },
    }),
    'confirm top-up',
  );
  return customer.token;
}

export function setup() {
  const run = key().slice(0, 8);
  const merchant = createMerchant(run);
  const customers = [];
  for (let index = 0; index < CUSTOMERS; index += 1) {
    customers.push(createFundedCustomer(run, index));
  }
  return { merchant, customers };
}

export default function (data) {
  const token = data.customers[Math.floor(Math.random() * data.customers.length)];
  const amountPaise = MIN_PAYMENT_PAISE + Math.floor(Math.random() * (MAX_PAYMENT_PAISE - MIN_PAYMENT_PAISE + 1));
  const response = call('POST', '/payments', {
    token,
    name: 'pay',
    body: { merchantId: data.merchant.merchantId, amountPaise, description: 'Load test order', pin: PIN },
  });
  const paid = check(response, {
    'payment succeeded': (r) => r.status < 300 && r.json('status') === 'SUCCEEDED',
  });
  if (paid) {
    paidPaise.add(amountPaise);
  }
}

export function teardown(data) {
  let walletTotal = 0;
  for (const token of data.customers) {
    walletTotal += required(call('GET', '/wallet', { token }), 'wallet').balancePaise;
  }
  const spent = data.customers.length * FUNDING_PAISE - walletTotal;
  const overview = required(call('GET', '/merchant/overview?days=1', { token: data.merchant.token }), 'overview');
  console.log(
    `ledger check: ${overview.capturedCount} payments captured, merchant volume ${overview.volumePaise} paise, ` +
      `customers spent ${spent} paise`,
  );
  if (overview.volumePaise !== spent) {
    fail(`money not conserved: merchant volume ${overview.volumePaise} != customers spent ${spent}`);
  }
}
