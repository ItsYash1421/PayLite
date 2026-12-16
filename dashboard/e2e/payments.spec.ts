import { expect, test } from "./support/fixtures";

test("filters payments by status through the URL", async ({ shop, signedIn: page }) => {
  await shop.pay(12_000, "E2E kept order");
  const returned = await shop.pay(18_000, "E2E returned order");
  await shop.refund(returned, 18_000);

  await page.goto("/payments");
  const rows = page.getByRole("main").getByRole("listitem");
  await expect(rows).toHaveCount(2);
  await expect(page.getByText("Showing 1–2 of 2")).toBeVisible();

  await page.getByRole("tab", { name: "Refunded", exact: true }).click();
  await expect(page).toHaveURL("/payments?status=REFUNDED");
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText("E2E returned order");

  await page.getByRole("tab", { name: "Succeeded" }).click();
  await expect(page).toHaveURL("/payments?status=SUCCEEDED");
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText("E2E kept order");

  await page.getByRole("tab", { name: "Failed" }).click();
  await expect(page.getByText("Nothing with this status")).toBeVisible();
});

test("refunds a payment in two steps and the ledger balances to zero", async ({ shop, signedIn: page }) => {
  await shop.pay(40_000, "E2E refund me");
  await page.goto("/payments");
  await page.getByRole("link", { name: /E2E refund me/ }).click();

  await expect(page.getByRole("heading", { name: "Payment details", level: 1 })).toBeVisible();
  const main = page.getByRole("main");
  await expect(main).toContainText("₹400.00");
  const youKeep = main.getByText("You keep").locator("xpath=..");
  await expect(youKeep).toContainText("₹392.00");

  await page.getByRole("button", { name: "Refund", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Refund payment" });
  const amount = dialog.getByLabel("Amount");
  await expect(amount).toHaveValue("400.00");

  await amount.fill("500");
  await expect(dialog.getByText("You can refund up to ₹400.00")).toBeVisible();
  await expect(dialog.getByRole("button", { name: /^Refund/ })).toBeDisabled();

  await dialog.getByRole("button", { name: "50%" }).click();
  await expect(amount).toHaveValue("200.00");
  await dialog.getByLabel("Reason (optional)").fill("Half portion served");
  await dialog.getByRole("button", { name: "Refund ₹200.00" }).click();

  await expect(dialog).toBeHidden();
  await expect(page.getByRole("status").filter({ hasText: "₹200.00 refunded" })).toBeVisible();
  await expect(main.getByText("Partly refunded").first()).toBeVisible();
  await expect(main).toContainText("Half portion served");
  await expect(youKeep).toContainText("₹196.00");

  await page.getByRole("button", { name: "Refund", exact: true }).click();
  await dialog.getByRole("button", { name: "Full" }).click();
  await expect(amount).toHaveValue("200.00");
  await dialog.getByRole("button", { name: "Refund ₹200.00" }).click();

  await expect(dialog).toBeHidden();
  await expect(youKeep).toContainText("₹0.00");
  await expect(page.getByRole("button", { name: "Refund", exact: true })).toHaveCount(0);

  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Overview" }).click();
  await expect(page.getByRole("region", { name: "Settlement balance" })).toContainText("₹0.00");
  await expect(page.getByRole("group", { name: "Refunds" })).toContainText("₹400.00");
});

test("shows a not-found state for an unknown payment", async ({ signedIn: page }) => {
  await page.goto("/payments/00000000-0000-4000-8000-000000000000");
  await expect(page.getByText("Payment not found")).toBeVisible();
});
