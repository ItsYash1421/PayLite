import { expect, signIn, test } from "./support/fixtures";

test("shows the ledger balance, stats and recent payments", async ({ page, shop }) => {
  await shop.pay(25_000, "E2E latte");
  await shop.pay(50_000, "E2E sandwich");
  await signIn(page, shop.merchant);

  await expect(page.getByRole("region", { name: "Settlement balance" })).toContainText("₹735.00");
  const collections = page.getByRole("group", { name: "Collections" });
  await expect(collections).toContainText("₹750.00");
  await expect(collections).toContainText("2 payments");
  await expect(page.getByRole("group", { name: "Success rate" })).toContainText("100%");
  await expect(page.getByRole("group", { name: "Net earnings" })).toContainText("₹735.00");
  await expect(page.getByRole("img", { name: "Daily collections" })).toBeVisible();

  const recent = page.getByRole("region", { name: "Recent payments" });
  await expect(recent.getByRole("listitem")).toHaveCount(2);
  await expect(recent).toContainText("E2E latte");
  await expect(recent).toContainText("E2E sandwich");
});

test("a new payment shows up live without a reload", async ({ page, shop }) => {
  await signIn(page, shop.merchant);
  await expect(page.getByText("Live", { exact: true })).toBeVisible();

  await shop.pay(30_000, "E2E live order");

  await expect(page.getByRole("status").filter({ hasText: "₹300.00 received" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Recent payments" })).toContainText("E2E live order");
  await expect(page.getByRole("region", { name: "Settlement balance" })).toContainText("₹294.00");
});

test("remembers dark mode across reloads", async ({ signedIn: page }) => {
  const html = page.locator("html");
  await expect(html).not.toHaveClass(/\bdark\b/);
  await page.getByRole("button", { name: "Switch to dark mode" }).click();
  await expect(html).toHaveClass(/\bdark\b/);
  await page.reload();
  await expect(html).toHaveClass(/\bdark\b/);
  await expect(page.getByRole("button", { name: "Switch to light mode" })).toBeVisible();
});
