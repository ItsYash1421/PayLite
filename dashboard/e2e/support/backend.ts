import { createHash, createHmac, randomUUID } from "node:crypto";
import type { APIRequestContext } from "@playwright/test";
import { API_URL, setting } from "./env";

export type Account = {
  email: string;
  password: string;
  fullName: string;
  token: string;
  merchantId?: string;
};

type AuthResponse = {
  accessToken: string;
  user: { merchantId?: string };
};

type Checkout = {
  payment: { id: string };
  checkout: { provider: string; orderId: string };
};

type CreatedPayment = { id: string; status: string };

async function call<T>(
  request: APIRequestContext,
  method: "GET" | "POST",
  path: string,
  options: { token?: string; body?: unknown } = {},
): Promise<T> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }
  if (method === "POST") {
    headers["Idempotency-Key"] = randomUUID();
  }
  const response = await request.fetch(`${API_URL}/api/v1${path}`, { method, headers, data: options.body });
  if (!response.ok()) {
    throw new Error(`${method} ${path} returned ${response.status()}: ${await response.text()}`);
  }
  return (await response.json()) as T;
}

export function newCredentials(role: string) {
  const suffix = randomUUID().slice(0, 8);
  return {
    email: `e2e-${role}-${suffix}@genzpay.test`,
    password: `E2e-${randomUUID()}`,
    fullName: role === "merchant" ? "Nisha Kapoor" : "Arjun Nair",
    businessName: `E2E Chai Co ${suffix}`,
  };
}

async function signup(request: APIRequestContext, type: "MERCHANT" | "CUSTOMER"): Promise<Account> {
  const credentials = newCredentials(type.toLowerCase());
  const auth = await call<AuthResponse>(request, "POST", "/auth/signup", { body: { ...credentials, type } });
  return { ...credentials, token: auth.accessToken, merchantId: auth.user.merchantId };
}

export const KYC_DETAILS = {
  legalName: "E2E Chai Company",
  businessType: "PROPRIETORSHIP",
  category: "FOOD_AND_BEVERAGES",
  city: "Pune",
  pan: "ABCPK1234L",
  accountHolder: "Nisha Kapoor",
  accountNumber: "500100123456",
  ifsc: "HDFC0001234",
};

export function adminCredentials() {
  return { email: setting("GENZPAY_ADMIN_EMAIL"), password: setting("GENZPAY_ADMIN_PASSWORD") };
}

async function adminToken(request: APIRequestContext): Promise<string> {
  const auth = await call<AuthResponse>(request, "POST", "/auth/login", { body: adminCredentials() });
  return auth.accessToken;
}

export function createPendingMerchant(request: APIRequestContext): Promise<Account> {
  return signup(request, "MERCHANT");
}

export async function submitKyc(request: APIRequestContext, merchant: Account) {
  await call(request, "POST", "/merchant/kyc", { token: merchant.token, body: KYC_DETAILS });
}

export async function approve(request: APIRequestContext, merchantId: string) {
  await call(request, "POST", `/admin/merchants/${merchantId}/approve`, { token: await adminToken(request) });
}

export async function createApplicant(request: APIRequestContext): Promise<Account> {
  const merchant = await createPendingMerchant(request);
  await submitKyc(request, merchant);
  return merchant;
}

export async function createMerchant(request: APIRequestContext): Promise<Account> {
  const merchant = await createApplicant(request);
  if (!merchant.merchantId) {
    throw new Error("Merchant signup returned no merchant id");
  }
  await approve(request, merchant.merchantId);
  return merchant;
}

export const CUSTOMER_PIN = "2580";

export async function createFundedCustomer(request: APIRequestContext, amountPaise: number): Promise<Account> {
  const customer = await signup(request, "CUSTOMER");
  await call(request, "POST", "/wallet/pin", { token: customer.token, body: { pin: CUSTOMER_PIN } });
  const started = await call<Checkout>(request, "POST", "/wallet/top-ups", {
    token: customer.token,
    body: { amountPaise },
  });
  if (started.checkout.provider !== "simulated") {
    throw new Error("End-to-end tests need the backend running with GATEWAY_PROVIDER=simulated");
  }
  const gatewayPaymentId = `pay_e2e_${randomUUID().slice(0, 12)}`;
  const signature = createHmac("sha256", setting("RAZORPAY_KEY_SECRET"))
    .update(`${started.checkout.orderId}|${gatewayPaymentId}`)
    .digest("hex");
  await call(request, "POST", `/wallet/top-ups/${started.payment.id}/confirm`, {
    token: customer.token,
    body: {
      razorpayOrderId: started.checkout.orderId,
      razorpayPaymentId: gatewayPaymentId,
      razorpaySignature: signature,
    },
  });
  return customer;
}

export async function pay(
  request: APIRequestContext,
  customer: Account,
  merchantId: string,
  amountPaise: number,
  description: string,
): Promise<string> {
  const payment = await call<CreatedPayment>(request, "POST", "/payments", {
    token: customer.token,
    body: { merchantId, amountPaise, description, pin: CUSTOMER_PIN },
  });
  return payment.id;
}

export async function refund(request: APIRequestContext, merchant: Account, paymentId: string, amountPaise: number) {
  await call(request, "POST", `/merchant/payments/${paymentId}/refunds`, {
    token: merchant.token,
    body: { amountPaise, reason: "Customer changed their mind" },
  });
}

export type HomeBanner = { id: string; title: string; placement: "HERO" | "STRIP"; imageUrl?: string };
export type HomeSlot = { layout: "CAROUSEL" | "SINGLE"; autoAdvanceSeconds: number };
export type AppConfig = { flags: Record<string, boolean>; banners: HomeBanner[]; slots: Record<string, HomeSlot> };

export function createCustomer(request: APIRequestContext): Promise<Account> {
  return signup(request, "CUSTOMER");
}

export function appConfig(request: APIRequestContext, customer: Account): Promise<AppConfig> {
  return call<AppConfig>(request, "GET", "/app/config", { token: customer.token });
}

export function stripTitles(config: AppConfig): string[] {
  return config.banners.filter((banner) => banner.placement === "STRIP").map((banner) => banner.title);
}

export function backendUrl(path: string): string {
  return API_URL + path;
}

export type PublishedRelease = { id: string; label: number; runtimeVersion: string; message: string };

export async function publishAppRelease(
  request: APIRequestContext,
  release: { runtimeVersion: string; message: string },
): Promise<PublishedRelease> {
  const token = await adminToken(request);
  const bundle = Buffer.from(`e2e bundle ${randomUUID()}`);
  const sha256 = createHash("sha256").update(bundle).digest("hex");
  const upload = await request.fetch(`${API_URL}/api/v1/admin/app-update-blobs/${sha256}`, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/octet-stream",
      "Idempotency-Key": randomUUID(),
    },
    data: bundle,
  });
  if (!upload.ok()) {
    throw new Error(`Uploading the bundle returned ${upload.status()}: ${await upload.text()}`);
  }
  const draft = await call<{ id: string }>(request, "POST", "/admin/app-releases", {
    token,
    body: {
      platform: "IOS",
      runtimeVersion: release.runtimeVersion,
      message: release.message,
      mandatory: false,
      entryPath: "main.jsbundle",
      files: [{ path: "main.jsbundle", sha256, sizeBytes: bundle.length }],
    },
  });
  return call<PublishedRelease>(request, "POST", `/admin/app-releases/${draft.id}/publish`, { token, body: {} });
}
