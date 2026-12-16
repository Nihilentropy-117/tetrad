import { test, expect } from "@playwright/test";

test("WebGL table deals, inspects art and restores a saved opening", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/?inspector");
  const click = (name: string) => page.getByRole("button", { name, exact: true }).click();
  await expect(page.locator(".hit")).toHaveCount(8);
  await click("Performance");
  await expect(page.getByText("PixiJS · WebGL")).toBeVisible();
  await click("Close");
  await click("Inspect Red 4");
  await expect
    .poll(() => page.locator("dialog img").evaluate((img) => (img as HTMLImageElement).naturalWidth))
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
  await page.goto("/?inspector");
  await expect(page.locator(".hit")).toHaveCount(8);
  await page.getByLabel("Performance").click();
  await expect(page.getByText("Canvas 2D")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator(".played .copy")).toBeInViewport({ ratio: 1 });
  await expect(page.locator(".hand .copy").first()).toBeInViewport({ ratio: 1 });
  await page.getByRole("button", { name: "Next card" }).click();
  await expect(page.locator(".hand .copy").nth(2)).toBeInViewport({ ratio: 1 });
  for (const card of await page.locator(".hand .hit").all()) {
    await card.scrollIntoViewIfNeeded();
    await expect(card.locator(".copy")).toBeInViewport({ ratio: 1 });
  }
  await page.locator(".hit").last().click();
  await expect(page.getByRole("dialog")).toBeVisible();
});

test("the opening shows illustrations and effects without inspection", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/?inspector");
  await expect(page.locator(".hit")).toHaveCount(8);
  await expect(page.locator(".played .copy")).toContainText("For Me Alone");
  await expect(page.locator(".hand .copy").nth(1)).toContainText("Second Wind");
  await page
    .locator(".hit img")
    .evaluateAll((imgs) => Promise.all(imgs.map((i) => (i as HTMLImageElement).decode())));
  for (const card of await page.locator(".hit").all()) {
    await expect(card.locator("img")).toBeInViewport({ ratio: 1 });
    await expect(card.locator(".copy")).toBeInViewport({ ratio: 1 });
    expect(
      await card.evaluate(
        (el) => el.scrollHeight <= el.clientHeight + 1 && el.scrollWidth <= el.clientWidth + 1,
      ),
    ).toBe(true);
  }
  await page.getByRole("button", { name: "Choose class" }).click();
  await page.getByRole("button", { name: /Scout/ }).click();
  await expect(page.locator(".hand .copy").nth(1)).toContainText("Standard attack");
  await expect(page.locator(".hand .copy").nth(3)).toContainText("Prepared");
});

test("all paintings load with editable labels and no printed card scans", async ({ page }) => {
  await page.goto("/?inspector");
  await expect(page.locator(".played .rank")).toHaveText("4");
  await expect(page.locator(".played .crest")).toHaveText("Knight");
  await expect(page.locator(".played .orb")).toBeVisible();
  await expect(page.locator(".played .identity")).not.toContainText("Red");
  await page.getByRole("button", { name: "Card gallery" }).click();
  const gallery = page.getByRole("combobox");
  const options = await gallery
    .locator("option")
    .evaluateAll((els) => els.map((el) => (el as HTMLOptionElement).value));
  expect(new Set(options).size).toBe(54);
  const sources = new Set<string>();
  for (const id of options) {
    await gallery.selectOption(id);
    const img = page.locator("dialog img");
    await expect(img).toHaveAttribute("src", "./reference/" + id.slice(0, -2) + "-art.webp");
    await img.evaluate((el) => (el as HTMLImageElement).decode());
    sources.add((await img.getAttribute("src"))!);
    await expect(page.locator("dialog h3")).not.toBeEmpty();
    await expect(page.locator("dialog [aria-live] p")).not.toBeEmpty();
  }
  expect(sources.size).toBe(54);
  await page.getByLabel("Next painting").click();
  await expect(gallery).toHaveValue(options[0]);
});
