import { expect, test } from "./support/fixtures";
import { signatureMatches, startWebhookReceiver, type WebhookReceiver } from "./support/webhook-receiver";

const DISPATCH_TIMEOUT_MS = 20_000;

let receiver: WebhookReceiver;

test.beforeAll(async () => {
  receiver = await startWebhookReceiver((path) => (path.startsWith("/down") ? 503 : 200));
});

test.afterAll(async () => {
  await receiver.close();
});

test("a merchant adds an endpoint and gets signed payment events", async ({ shop, signedIn: page }) => {
  const path = `/shop-${shop.merchant.merchantId}`;
  await page.goto("/webhooks");
  await expect(page.getByText("No endpoints yet")).toBeVisible();
  await expect(page.getByText("Nothing sent yet")).toBeVisible();

  await page.getByRole("button", { name: "Add endpoint" }).click();
  const dialog = page.getByRole("dialog", { name: "Add an endpoint" });
  await dialog.getByLabel("Endpoint URL").fill("shop.example.com");
  await expect(dialog.getByText("Enter a full URL like https://example.com/webhooks")).toBeVisible();
  await dialog.getByLabel("Endpoint URL").fill(receiver.url(path));
  await dialog.getByText("Payout created").click();
  await dialog.getByRole("button", { name: "Add endpoint" }).click();

  const added = page.getByRole("dialog", { name: "Endpoint added" });
  const secret = (await added.getByTestId("webhook-secret").textContent()) ?? "";
  expect(secret).toMatch(/^whsec_/);
  await added.getByRole("button", { name: "Done" }).click();

  const endpoints = page.getByRole("region", { name: "Webhook endpoints" });
  await expect(endpoints).toContainText(receiver.url(path));
  await expect(endpoints).not.toContainText("Payout created");
  await expect(endpoints).toContainText(`Secret whsec_…${secret.slice(-4)}`);

  const paymentId = await shop.pay(45_000, "E2E webhook order");
  await expect
    .poll(() => receiver.received.filter((hook) => hook.path === path).length, { timeout: DISPATCH_TIMEOUT_MS })
    .toBe(1);
  const delivered = receiver.received.find((hook) => hook.path === path);
  expect(delivered?.headers["genzpay-event-type"]).toBe("payment.succeeded");
  expect(delivered && signatureMatches(delivered, secret)).toBe(true);
  expect(JSON.parse(delivered?.body ?? "{}").data.paymentId).toBe(paymentId);

  const deliveries = page.getByRole("region", { name: "Webhook deliveries" });
  await expect(deliveries).toContainText("Payment succeeded");
  await expect(deliveries).toContainText("Delivered", { timeout: DISPATCH_TIMEOUT_MS });
  await deliveries.getByRole("button", { name: /Payment succeeded/ }).click();
  const detail = page.getByRole("dialog", { name: "Webhook delivery" });
  await expect(detail).toContainText("Attempt 1 · HTTP 200");
  await expect(detail).toContainText(paymentId);
  await expect(detail.getByRole("button", { name: "Send again" })).toBeVisible();
  await page.screenshot({ path: "test-results/webhook-delivery.png" });
});

test("a failing endpoint retries and the merchant can send again", async ({ shop, signedIn: page }) => {
  const path = `/down-${shop.merchant.merchantId}`;
  await page.goto("/webhooks");
  await page.getByRole("button", { name: "Add endpoint" }).click();
  const dialog = page.getByRole("dialog", { name: "Add an endpoint" });
  await dialog.getByLabel("Endpoint URL").fill(receiver.url(path));
  await dialog.getByRole("button", { name: "Add endpoint" }).click();
  await page.getByRole("dialog", { name: "Endpoint added" }).getByRole("button", { name: "Done" }).click();

  await page.getByRole("region", { name: "Webhook endpoints" }).getByRole("button", { name: "Send test" }).click();
  const deliveries = page.getByRole("region", { name: "Webhook deliveries" });
  await expect(deliveries).toContainText("Test event");
  await expect(deliveries).toContainText("Retrying", { timeout: DISPATCH_TIMEOUT_MS });
  await expect(deliveries).toContainText("HTTP 503");

  await deliveries.getByRole("button", { name: /Test event/ }).click();
  const detail = page.getByRole("dialog", { name: "Webhook delivery" });
  await expect(detail).toContainText("Attempt 1 · HTTP 503");
  await detail.getByRole("button", { name: "Send again" }).click();
  await expect(detail).toContainText("Attempt 2 · HTTP 503", { timeout: DISPATCH_TIMEOUT_MS });
  await expect(detail).toContainText("in 5 minutes");

  await page.keyboard.press("Escape");
  await expect(detail).toBeHidden();
  await page.getByRole("tab", { name: "Failed" }).click();
  await expect(page.getByText("No deliveries here")).toBeVisible();
  await page.getByRole("tab", { name: "Retrying" }).click();
  await expect(deliveries).toContainText("Test event");
});
