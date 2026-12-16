import { adminCredentials } from "./support/backend";
import { expect, signIn, test } from "./support/fixtures";

function indiaDay(daysAgo: number): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(Date.now() - daysAgo * 86_400_000);
}

test("the platform admin runs reconciliation for a day and opens the run", async ({ shop, page }) => {
  await shop.pay(30_000, "E2E reconciled order");
  await signIn(page, adminCredentials(), "/admin");
  await page.getByRole("link", { name: "Reconciliation" }).click();
  await expect(page).toHaveURL("/admin/reconciliation");
  await expect(page.getByRole("group", { name: "Open mismatches" })).toBeVisible();

  await page.getByRole("button", { name: "Run now" }).click();
  const dialog = page.getByRole("dialog", { name: "Run reconciliation" });
  await expect(dialog.getByLabel("Day")).toHaveValue(indiaDay(1));
  await dialog.getByLabel("Day").fill(indiaDay(-1));
  await expect(dialog.getByText("Pick today or an earlier day")).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Start run" })).toBeDisabled();
  await dialog.getByLabel("Day").fill(indiaDay(0));
  await dialog.getByRole("button", { name: "Start run" }).click();

  await expect(page).toHaveURL(/\/admin\/reconciliation\/[0-9a-f-]{36}$/);
  await expect(page.getByText("Completed").first()).toBeVisible();
  await expect(page.getByText("Run by hand", { exact: true })).toBeVisible();
  const payments = page.getByRole("term").filter({ hasText: /^Payments$/ }).locator("xpath=following-sibling::dd");
  expect(Number((await payments.textContent())?.replace(/,/g, ""))).toBeGreaterThan(0);

  await page.getByRole("link", { name: "Reconciliation" }).first().click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByRole("link", { name: /Run by hand/ }).first()).toBeVisible();
});
