import { newCredentials } from "./support/backend";
import { expect, test } from "./support/fixtures";

test("sends signed-out visitors to sign in, then back to where they were going", async ({ page, shop }) => {
  await page.goto("/payments");
  await expect(page).toHaveURL(/\/login\?next=%2Fpayments$/);
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();

  await page.getByLabel("Work email").fill(shop.merchant.email);
  await page.getByLabel("Password").fill(shop.merchant.password);
  await page.getByRole("button", { name: "Sign in" }).click();

  await expect(page).toHaveURL("/payments");
  await expect(page.getByRole("heading", { name: "Payments", level: 1 })).toBeVisible();
});

test("rejects a wrong password without putting it in the URL", async ({ page, shop }) => {
  const wrongPassword = "definitely-not-it";
  await page.goto("/login");
  await page.getByLabel("Work email").fill(shop.merchant.email);
  await page.getByLabel("Password").fill(wrongPassword);
  await page.getByRole("button", { name: "Sign in" }).click();

  await expect(page.locator("form").getByRole("alert")).toBeVisible();
  await expect(page).toHaveURL("/login");
  expect(page.url()).not.toContain(wrongPassword);
});

test("a new merchant signs up, sees empty states and signs out", async ({ page }) => {
  const merchant = newCredentials("merchant");
  await page.goto("/signup");
  await page.getByLabel("Business name").fill(merchant.businessName);
  await page.getByLabel("Your name").fill(merchant.fullName);
  await page.getByLabel("Work email").fill(merchant.email);
  await page.getByLabel("Password").fill(merchant.password);
  await page.getByRole("button", { name: "Create merchant account" }).click();

  await expect(page).toHaveURL("/");
  await expect(page.getByRole("heading", { name: "Overview", level: 1 })).toBeVisible();
  await expect(page.getByRole("region", { name: "Settlement balance" })).toContainText("₹0.00");
  await expect(page.getByRole("region", { name: "Recent payments" })).toContainText("Nothing here yet");

  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Payments" }).click();
  await expect(page.getByText("No payments yet")).toBeVisible();

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL("/login");
});
