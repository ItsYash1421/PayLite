import { expect, test } from "./support/fixtures";

const BANK_SETTLE_TIMEOUT_MS = 60_000;

test("a merchant withdraws to the bank and the payout settles with a UTR", async ({ shop, signedIn: page }) => {
  test.setTimeout(BANK_SETTLE_TIMEOUT_MS + 30_000);
  await shop.pay(100_000, "E2E bulk order");
  await page.goto("/settlements");
  const balance = page.getByRole("region", { name: "Available balance" });
  await expect(balance).toContainText("₹980.00");

  await page.getByRole("button", { name: "Withdraw to bank" }).click();
  const dialog = page.getByRole("dialog", { name: "Withdraw to bank" });
  await dialog.getByLabel("Amount").fill("2000");
  await expect(dialog.getByText("You can withdraw up to ₹980.00")).toBeVisible();
  await dialog.getByLabel("Amount").fill("500");
  await dialog.getByRole("button", { name: "Withdraw ₹500.00" }).click();
  await expect(dialog).toBeHidden();

  await expect(balance).toContainText("₹480.00");
  const payouts = page.getByRole("region", { name: "Payouts" });
  await expect(payouts).toContainText("Processing");
  await expect(payouts).toContainText("Paid", { timeout: BANK_SETTLE_TIMEOUT_MS });
  await expect(payouts).toContainText(/UTR GPAY\d{14}/);
});
