import { test as base, expect, type Page } from "@playwright/test";
import { createFundedCustomer, createMerchant, pay, refund, type Account } from "./backend";

const CUSTOMER_FUNDS_PAISE = 1_000_000;

export type Shop = {
  merchant: Account;
  pay: (amountPaise: number, description: string) => Promise<string>;
  refund: (paymentId: string, amountPaise: number) => Promise<void>;
};

export async function signIn(page: Page, account: Pick<Account, "email" | "password">, home: string = "/") {
  await page.goto("/login");
  await page.getByLabel("Work email").fill(account.email);
  await page.getByLabel("Password").fill(account.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(home);
}

export const test = base.extend<{ shop: Shop; signedIn: Page }>({
  shop: async ({ request }, provide) => {
    const merchant = await createMerchant(request);
    const customer = await createFundedCustomer(request, CUSTOMER_FUNDS_PAISE);
    const merchantId = merchant.merchantId;
    if (!merchantId) {
      throw new Error("Merchant signup returned no merchant id");
    }
    await provide({
      merchant,
      pay: (amountPaise, description) => pay(request, customer, merchantId, amountPaise, description),
      refund: (paymentId, amountPaise) => refund(request, merchant, paymentId, amountPaise),
    });
  },
  signedIn: async ({ page, shop }, provide) => {
    await signIn(page, shop.merchant);
    await provide(page);
  },
});

export { expect };
