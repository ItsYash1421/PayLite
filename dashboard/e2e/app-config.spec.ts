import { randomUUID } from "node:crypto";
import { adminCredentials, appConfig, backendUrl, createCustomer, stripTitles } from "./support/backend";
import { expect, signIn, test } from "./support/fixtures";

test.describe.configure({ mode: "serial" });

test("the platform admin publishes a home banner that customers get at once", async ({ page, request }) => {
  const title = `Weekend coins ${randomUUID().slice(0, 4)}`;
  const customer = await createCustomer(request);
  await signIn(page, adminCredentials(), "/admin");
  await page.goto("/admin/banners");
  await expect(page.getByText("Pay any shop in one scan").first()).toBeVisible();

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

  expect(stripTitles(await appConfig(request, customer))[0]).toBe(title);
  await page.screenshot({ path: "test-results/admin-banners.png", fullPage: true });

  await page.getByRole("button", { name: `Delete ${title}` }).click();
  await page.getByRole("dialog", { name: "Delete this banner?" }).getByRole("button", { name: "Delete banner" }).click();
  await expect(page.getByRole("status").filter({ hasText: `Deleted "${title}"` })).toBeVisible();
  expect((await appConfig(request, customer)).banners.map((banner) => banner.title)).not.toContain(title);
});

test("the platform admin uploads a creative and publishes it as the home cover", async ({ page, request }) => {
  const title = `Festive cover ${randomUUID().slice(0, 4)}`;
  const customer = await createCustomer(request);
  await signIn(page, adminCredentials(), "/admin");
  await page.goto("/admin/banners");
  await page.getByRole("button", { name: "New banner" }).click();
  const dialog = page.getByRole("dialog", { name: "New home banner" });
  await dialog.getByLabel("Placement").selectOption("HERO");
  await dialog.getByLabel("Title").fill(title);
  await dialog.getByLabel("Copy").fill("Pay any shop this festive week");
  await dialog.getByRole("button", { name: "Publish banner" }).click();
  await expect(dialog.getByText("A cover needs an uploaded image.")).toBeVisible();

  const png = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 375;
    canvas.height = 460;
    const pen = canvas.getContext("2d")!;
    pen.fillStyle = "#0d1c45";
    pen.fillRect(0, 0, 375, 460);
    pen.fillStyle = "#22d3ee";
    pen.font = "bold 40px sans-serif";
    pen.fillText("Test cover", 40, 230);
    return canvas.toDataURL("image/png").split(",")[1];
  });
  await dialog.getByLabel("Upload banner image").setInputFiles({
    name: "e2e-test-cover.png",
    mimeType: "image/png",
    buffer: Buffer.from(png, "base64"),
  });
  await expect(dialog.getByRole("button", { name: "e2e test cover", pressed: true })).toBeVisible();
  await expect(dialog.getByRole("img", { name: title })).toBeVisible();
  await dialog.getByLabel("Button opens").selectOption("SCAN");
  await dialog.getByLabel("Button label").fill("Scan & pay");
  await page.screenshot({ path: "test-results/admin-cover-editor.png" });
  await dialog.getByRole("button", { name: "Publish banner" }).click();
  await expect(dialog).toBeHidden();

  const cover = (await appConfig(request, customer)).banners.find((banner) => banner.title === title);
  expect(cover?.placement).toBe("HERO");
  expect(cover?.imageUrl).toMatch(/^\/api\/v1\/banner-images\/[0-9a-f-]{36}$/);
  const image = await request.get(backendUrl(cover!.imageUrl!));
  expect(image.status()).toBe(200);
  expect(image.headers()["content-type"]).toBe("image/png");
  await page.screenshot({ path: "test-results/admin-banners-with-covers.png", fullPage: true });

  await page.getByRole("button", { name: `Delete ${title}` }).click();
  await page.getByRole("dialog", { name: "Delete this banner?" }).getByRole("button", { name: "Delete banner" }).click();
  await expect(page.getByRole("status").filter({ hasText: `Deleted "${title}"` })).toBeVisible();
});

test("the platform admin switches the strip between one banner and a carousel", async ({ page, request }) => {
  const customer = await createCustomer(request);
  await signIn(page, adminCredentials(), "/admin");
  await page.goto("/admin/banners");
  const strip = page.getByRole("group", { name: "Strip below the actions" });
  await expect(strip.getByRole("tab", { name: "Carousel", selected: true })).toBeVisible();

  await strip.getByRole("tab", { name: "One banner" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Strip below the actions shows one banner" })).toBeVisible();
  await expect(strip.getByLabel("Banners")).toBeDisabled();
  const single = await appConfig(request, customer);
  expect(single.slots.STRIP.layout).toBe("SINGLE");
  expect(stripTitles(single)).toHaveLength(1);
  await page.screenshot({ path: "test-results/admin-banner-layout.png" });

  await strip.getByRole("tab", { name: "Carousel" }).click();
  await expect(strip.getByLabel("Banners")).toBeEnabled();
  await strip.getByLabel("Auto-advance").selectOption("8");
  await expect(page.getByRole("status").filter({ hasText: "moves every 8 s" })).toBeVisible();
  const carousel = await appConfig(request, customer);
  expect(carousel.slots.STRIP).toEqual({ layout: "CAROUSEL", autoAdvanceSeconds: 8 });
  expect(stripTitles(carousel).length).toBeGreaterThan(1);
  await strip.getByLabel("Auto-advance").selectOption("5");
  await expect(page.getByRole("status").filter({ hasText: "moves every 5 s" })).toBeVisible();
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
