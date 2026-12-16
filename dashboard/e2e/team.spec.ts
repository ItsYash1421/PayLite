import { expect, test } from "./support/fixtures";

test("an admin invites a viewer who joins with a one-time link", async ({ browser, signedIn: page }) => {
  const email = `e2e-viewer-${Date.now()}@genzpay.test`;
  await page.goto("/team");
  await page.getByRole("button", { name: "Invite member" }).click();
  await page.getByLabel("Work email").fill(email);
  await page.getByRole("button", { name: "Create invite link" }).click();
  const link = (await page.getByTestId("invite-link").textContent()) ?? "";
  expect(link).toMatch(/\/invite\/[\w-]{43}$/);
  await page.getByRole("button", { name: "Done" }).click();
  await expect(page.getByRole("region", { name: "Team members" })).toContainText("Invite sent");

  const viewerPage = await browser.newPage();
  await viewerPage.goto(link);
  await expect(viewerPage.getByText(email)).toBeVisible();
  await viewerPage.getByLabel("Your name").fill("Rohan Viewer");
  await viewerPage.getByLabel("Create a password").fill("viewer-pass-1");
  await viewerPage.getByRole("button", { name: "Join team" }).click();
  await expect(viewerPage).toHaveURL("/");
  await expect(viewerPage.getByText("Viewer ·")).toBeVisible();

  await viewerPage.goto("/settlements");
  await expect(viewerPage.getByRole("region", { name: "Available balance" })).toBeVisible();
  await expect(viewerPage.getByRole("button", { name: "Withdraw to bank" })).toHaveCount(0);

  const reused = await browser.newPage();
  await reused.goto(link);
  await expect(reused.getByText("This invite link doesn't work")).toBeVisible();

  await page.reload();
  await expect(page.getByRole("region", { name: "Team members" })).toContainText("Rohan Viewer");
});
