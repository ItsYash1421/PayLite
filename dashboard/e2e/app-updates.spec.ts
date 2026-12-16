import { randomUUID } from "node:crypto";
import { adminCredentials, publishAppRelease } from "./support/backend";
import { expect, signIn, test } from "./support/fixtures";

test("the platform admin sees live app updates and rolls one back", async ({ page, request }) => {
  const runtimeVersion = `e2e-${randomUUID().slice(0, 6)}`;
  await publishAppRelease(request, { runtimeVersion, message: `Older Pay copy ${runtimeVersion}` });
  const newest = await publishAppRelease(request, { runtimeVersion, message: `Newer Pay copy ${runtimeVersion}` });

  await signIn(page, adminCredentials(), "/admin");
  await page.getByRole("link", { name: "App updates" }).click();
  await expect(page).toHaveURL("/admin/app-updates");
  await expect(page.getByText("npm run publish-update")).toBeVisible();

  const newestRow = page.getByRole("listitem").filter({ hasText: `Newer Pay copy ${runtimeVersion}` });
  const olderRow = page.getByRole("listitem").filter({ hasText: `Older Pay copy ${runtimeVersion}` });
  await expect(newestRow.getByText(`Update ${newest.label}`)).toBeVisible();
  await expect(newestRow.getByText("Serving")).toBeVisible();
  await expect(newestRow.getByText(/^\d+ B · 1 file$/)).toBeVisible();
  await expect(olderRow.getByText("Live", { exact: true })).toBeVisible();

  await newestRow.getByRole("button", { name: "Roll back" }).click();
  const dialog = page.getByRole("dialog", { name: `Roll back iOS ${runtimeVersion} · update ${newest.label}?` });
  await dialog.getByRole("button", { name: "Roll back" }).click();

  await expect(page.getByText(`iOS ${runtimeVersion} · update ${newest.label} is rolled back`)).toBeVisible();
  await expect(newestRow.getByText("Rolled back")).toBeVisible();
  await expect(newestRow.getByRole("button", { name: "Roll back" })).toHaveCount(0);
  await page.reload();
  await expect(olderRow.getByText("Serving")).toBeVisible();
  await page.screenshot({ path: "test-results/app-updates.png", fullPage: true });
});
