import { test, expect, type Page } from "@playwright/test";
async function setup(page: Page, format: string, seed: string) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.getByRole("combobox", { name: "Match" }).selectOption(format);
  await page.locator("summary").click();
  await page.getByLabel("Deal seed").fill(seed);
  await page.getByText("Deal cards", { exact: true }).click();
}
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
for (const [mode, seed, result, reason] of [
  ["2", "test96", "Seat 1 wins", "Empty hand"],
  ["teams", "test42", "Team B wins", "Last standing"],
]) {
  test("plays through " + reason + " using only local controls", async ({ page }) => {
    test.setTimeout(120000);
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await setup(page, mode, seed);
    for (let i = 0; i < 100; i++) {
      await expect(page.locator("main")).toHaveAttribute("aria-busy", "false");
      if (await page.locator(".result").count()) break;
      if (await button(page, "Reveal hand").count()) {
        await expect(page.locator(".hit,dialog img,dialog li")).toHaveCount(0);
        await button(page, "Reveal hand").click();
        continue;
      }
      if (await button(page, "Choose class").count()) {
        await button(page, "Choose class").click();
        await page.getByRole("button", { name: /Zerker/ }).click();
        continue;
      }
      const plays = page.locator('.hand button[aria-label^="Play "]');
      if (await plays.count()) {
        await plays.first().click();
        const color = page.getByLabel("New color");
        if (await color.count()) await color.selectOption("red");
        const targets = page.locator("dialog button[aria-pressed]");
        if (await targets.count()) {
          const controller = await page.locator(".bar strong").innerText();
          const enemy = Number(controller[5]) % 2 === 0 ? /Seat [13]/ : /Seat [24]/;
          await targets.filter({ hasText: enemy }).first().click();
        }
        await button(page, "Confirm play").click();
      } else if (await button(page, "Draw card").count()) await button(page, "Draw card").click();
      else await button(page, "End turn").click();
    }
    await expect(page.locator(".result")).toContainText(result);
    await expect(page.locator(".result")).toContainText(reason);
    await page.reload();
    await button(page, "Resume slot 1").click();
    await expect(page.locator(".result")).toContainText(result);
    await button(page, "Rematch").click();
    await button(page, "Deal rematch").click();
    await button(page, "Reveal hand").click();
    await expect(button(page, "Choose class")).toBeVisible();
    await expect(page.locator(".roster,.result")).toHaveCount(0);
    expect(errors).toEqual([]);
  });
}

test("restore pending dealer choice, then privately order Scout draws", async ({ page }) => {
  test.setTimeout(60000);
  await page.setViewportSize({ width: 390, height: 844 });
  await setup(page, "2", "seed2");
  for (const cls of ["Scout", "Knight"]) {
    await button(page, "Reveal hand").click();
    await button(page, "Choose class").click();
    await page.getByRole("button", { name: new RegExp(cls) }).click();
  }
  await expect(page.getByRole("heading", { name: /Dealer/ })).toBeVisible();
  await button(page, "Close").click();
  await button(page, "Saves · 1").click();
  const file = page.waitForEvent("download");
  await button(page, "Export match").click();
  const path = await (await file).path();
  await page.locator("input[type=file]").setInputFiles(path);
  await expect(page.locator(".lobby")).toContainText("Pass to Seat 2");
  await button(page, "Reveal hand").click();
  await page.getByRole("button", { name: "◆ red", exact: true }).click();
  await button(page, "Reveal hand").click();
  await button(page, "Draw card").click();
  await expect(page.getByRole("heading", { name: /Return 2 cards/ })).toBeVisible();
  await expect(page.locator(".bar")).not.toContainText("End turn");
  await page
    .locator("dialog[open] button")
    .filter({ hasText: /^[12] · / })
    .first()
    .click();
  await page.locator("dialog[open] button").filter({ hasText: /^2 · / }).first().click();
  await button(page, "Earlier").last().click();
  await button(page, "Confirm choice").click();
  await button(page, "End turn").click();
  await expect(page.locator(".lobby")).toContainText("Pass to Seat 2");
});
