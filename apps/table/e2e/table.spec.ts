import { test, expect } from "@playwright/test";

test("WebGL table deals, inspects art and restores a saved opening", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  const click = (name: string) => page.getByRole("button", { name, exact: true }).click();
  await expect(page.locator(".hit")).toHaveCount(8);
  await click("Performance");
  await expect(page.getByText("PixiJS · WebGL")).toBeVisible();
  await click("Close");
  await click("Inspect Red 4");
  await expect
    .poll(() => page.locator("img").evaluate((img) => (img as HTMLImageElement).naturalWidth))
    .toBeGreaterThan(0);
  await click("Close");
  for (let n = 1; n <= 4; n++) {
    await click("Seat " + n);
    await click("Choose class");
    await page.getByRole("button", { name: /Knight/ }).click();
  }
  await expect(page.getByRole("heading", { name: "Classes revealed" })).toBeVisible();
  await click("Opening files");
  const saved = page.waitForEvent("download");
  await click("Save file");
  const path = await (await saved).path();
  await click("Close");
  await click("New deal");
  await page.getByLabel("Deal seed").fill("EMBER");
  await click("Deal cards");
  await expect(page.locator(".hit").first()).toHaveAttribute("aria-label", "Inspect Blue 5");
  await click("Opening files");
  await page
    .locator("input")
    .setInputFiles({ name: "bad.json", mimeType: "application/json", buffer: Buffer.from("{}") });
  await expect(page.getByRole("alert")).toBeVisible();
  await page.locator("input").setInputFiles(path);
  await expect(page.getByRole("heading", { name: "Classes revealed" })).toBeVisible();
  await click("Replay opening");
  await expect(page.locator(".hit").first()).toHaveAttribute("aria-label", "Inspect Red 4");
  await expect(page.getByText("Opening deal")).toBeVisible();
  expect(errors).toEqual([]);
});

test("mobile and reduced motion work without WebGL", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = new Proxy(get, {
      apply(fn, canvas, args) {
        return args[0] === "webgl2" ? null : Reflect.apply(fn, canvas, args);
      },
    });
  });
  await page.goto("/");
  await expect(page.locator(".hit")).toHaveCount(8);
  await page.getByLabel("Performance").click();
  await expect(page.getByText("Canvas 2D")).toBeVisible();
  await page.keyboard.press("Escape");
  for (const card of await page.locator(".hit").all())
    await expect(card).toBeInViewport({ ratio: 0.97 });
  await page.locator(".hit").last().click();
  await expect(page.getByRole("dialog")).toBeVisible();
});
