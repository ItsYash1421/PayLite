import { adminCredentials, createApplicant, createPendingMerchant, KYC_DETAILS } from "./support/backend";
import { expect, signIn, test } from "./support/fixtures";

test("a merchant submits KYC, the platform admin approves it and the QR goes live", async ({ browser, request }) => {
  const merchant = await createPendingMerchant(request);
  const merchantPage = await browser.newPage();
  await signIn(merchantPage, merchant);

  await merchantPage.getByLabel("Legal business name").fill(KYC_DETAILS.legalName);
  await merchantPage.getByLabel("City").fill(KYC_DETAILS.city);
  await merchantPage.getByLabel("PAN").fill(KYC_DETAILS.pan.toLowerCase());
  await expect(merchantPage.getByLabel("PAN")).toHaveValue(KYC_DETAILS.pan);
  await merchantPage.getByLabel("Account holder").fill(KYC_DETAILS.accountHolder);
  await merchantPage.getByLabel("IFSC").fill(KYC_DETAILS.ifsc);
  await merchantPage.getByLabel("Account number", { exact: true }).fill(KYC_DETAILS.accountNumber);
  await merchantPage.getByLabel("Confirm account number").fill("500100000000");
  await merchantPage.getByRole("button", { name: "Submit for review" }).click();
  await expect(merchantPage.getByText("Account numbers don't match")).toBeVisible();

  await merchantPage.getByLabel("Confirm account number").fill(KYC_DETAILS.accountNumber);
  await merchantPage.getByRole("button", { name: "Submit for review" }).click();
  await expect(merchantPage.getByRole("heading", { name: "Your application is under review" })).toBeVisible();
  await expect(merchantPage.getByText("HDFC Bank")).toBeVisible();

  const adminPage = await browser.newPage();
  await signIn(adminPage, adminCredentials(), "/admin");
  await adminPage.goto(`/admin/merchants/${merchant.merchantId}`);
  const checks = adminPage.getByRole("listitem").filter({ hasText: "passed" });
  await expect(checks).toHaveCount(3);
  await adminPage.getByRole("button", { name: "Approve" }).click();
  await expect(adminPage.getByRole("status").filter({ hasText: "Merchant approved" })).toBeVisible();
  await expect(adminPage.getByText("Accepting payments.")).toBeVisible();

  await merchantPage.goto("/qr");
  const qr = merchantPage.getByTestId("merchant-qr");
  await expect(qr).toBeVisible();
  await expect(qr).toHaveAttribute("data-payload", /^genzpay:\/\/pay\?pa=[a-z0-9]+%40genzpay&pn=/);
});

test("a rejected merchant sees the reason and can submit again", async ({ browser, request }) => {
  const merchant = await createApplicant(request);
  const adminPage = await browser.newPage();
  await signIn(adminPage, adminCredentials(), "/admin");
  await adminPage.goto(`/admin/merchants/${merchant.merchantId}`);
  await adminPage.getByRole("button", { name: "Reject" }).click();
  const dialog = adminPage.getByRole("dialog", { name: "Reject application" });
  await dialog.getByLabel("Reason").fill("Bank statement name does not match");
  await dialog.getByRole("button", { name: "Reject" }).click();
  await expect(dialog).toBeHidden();
  await expect(adminPage.getByText("Bank statement name does not match").first()).toBeVisible();

  const merchantPage = await browser.newPage();
  await signIn(merchantPage, merchant);
  await expect(merchantPage.getByText("We couldn't approve your application")).toBeVisible();
  await expect(merchantPage.getByText("Bank statement name does not match")).toBeVisible();
  await expect(merchantPage.getByRole("button", { name: "Submit for review" })).toBeVisible();
});

test("merchants and customers can't open the admin console", async ({ page, shop }) => {
  await signIn(page, shop.merchant);
  await page.goto("/admin");
  await expect(page).toHaveURL("/");
});
