import { expect, test } from "./support/fixtures";

test("works on a phone: tabs, payment rows and the refund sheet", async ({ shop, signedIn: page }) => {
  await shop.pay(15_000, "E2E mobile order");

  const tabs = page.getByRole("navigation", { name: "Mobile" });
  await expect(tabs).toBeVisible();
  await expect(page.getByRole("complementary")).toBeHidden();

  await tabs.getByRole("link", { name: "Payments" }).click();
  await expect(page).toHaveURL("/payments");
  const row = page.getByRole("main").getByRole("listitem").first();
  await expect(row).toContainText("E2E mobile order");
  await expect(row.getByText("Succeeded").filter({ visible: true })).toHaveCount(1);

  await row.getByRole("link").click();
  await page.getByRole("button", { name: "Refund", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Refund payment" });
  await expect(dialog).toBeVisible();

  const sheetBottom = async () => {
    const box = await dialog.boundingBox();
    return box ? Math.round(box.y + box.height) : null;
  };
  await expect.poll(sheetBottom).toBe(page.viewportSize()?.height);

  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(dialog).toBeHidden();
});
