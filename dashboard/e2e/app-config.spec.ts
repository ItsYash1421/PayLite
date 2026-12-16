import { randomUUID } from "node:crypto";
import { adminCredentials, appConfig, createCustomer } from "./support/backend";
import { expect, signIn, test } from "./support/fixtures";

test.describe.configure({ mode: "serial" });

test("the platform admin publishes a home banner that customers get at once", async ({ page, request }) => {
  const title = `Weekend coins ${randomUUID().slice(0, 4)}`;
  const customer = await createCustomer(request);
  await signIn(page, adminCredentials(), "/admin");
  await page.goto("/admin/banners");
  await expect(page.getByText("Make your first payment").first()).toBeVisible();

  await page.getByRole("button", { name: "New banner" }).click();
  const dialog = page.getByRole("dialog", { name: "New home banner" });
  await dialog.getByLabel("Title").fill(title);
  await dialog.getByLabel("Copy").fill("Double coins on every scan this weekend");
  await dialog.getByLabel("Colour").selectOption("AMBER");
  await dialog.getByLabel("Button opens").selectOption("REWARDS");
  await dialog.getByLabel("Button label").fill("See rewards");
  await dialog.getByLabel("Priority").fill("900");
  await expect(dialog.getByText(title)).toBeVisible();
  await page.screenshot({ path: "test-results/admin-banner-editor.png" });
  await dialog.getByRole("button", { name: "Publish banner" }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole("status").filter({ hasText: `Saved "${title}"` })).toBeVisible();

  expect((await appConfig(request, customer)).banners[0]?.title).toBe(title);
  await page.screenshot({ path: "test-results/admin-banners.png", fullPage: true });

  await page.getByRole("button", { name: `Delete ${title}` }).click();
  await page.getByRole("dialog", { name: "Delete this banner?" }).getByRole("button", { name: "Delete banner" }).click();
  await expect(page.getByRole("status").filter({ hasText: `Deleted "${title}"` })).toBeVisible();
  expect((await appConfig(request, customer)).banners.map((banner) => banner.title)).not.toContain(title);
});

test("the platform admin switches a wallet feature off and back on", async ({ page, request }) => {
  const customer = await createCustomer(request);
  await signIn(page, adminCredentials(), "/admin");
  await page.goto("/admin/flags");
  const spends = page.getByRole("switch", { name: "Spends tab" });
  await expect(spends).toHaveAttribute("aria-checked", "true");

  await spends.click();
  await expect(page.getByRole("status").filter({ hasText: "Spends tab is off" })).toBeVisible();
  expect((await appConfig(request, customer)).flags.SPENDS).toBe(false);
  await page.screenshot({ path: "test-results/admin-flags.png", fullPage: true });

  await spends.click();
  await expect(page.getByRole("status").filter({ hasText: "Spends tab is on" })).toBeVisible();
  expect((await appConfig(request, customer)).flags.SPENDS).toBe(true);
});
