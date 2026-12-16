import { test, expect } from "@playwright/test";

test("Frenzy animates the public play and respects presentation preferences", async ({ page }) => {
  test.setTimeout(90000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const click = (name: string) => page.getByRole("button", { name, exact: true }).click();
  await page.getByRole("combobox", { name: "Match" }).selectOption("2");
  await page.locator("summary").click();
  await page.getByLabel("Deal seed").fill("spell19");
  await click("Deal cards");
  for (let i = 0; i < 2; i++) {
    await click("Reveal hand");
    await click("Choose class");
    await page.getByRole("button", { name: /Zerker/ }).click();
  }
  await click("Reveal hand");
  await click("Play Red 3");
  await click("Confirm play");
  await expect(page.locator(".flight img")).toHaveAttribute("src", "./reference/red-3-art.webp");
  await expect(page.locator(".spectacle")).toContainText("Frenzy");
  await expect(page.locator(".hand")).toHaveCount(0);
  await click("Sound and effects");
  await click("Mute all");
  await click("Full motion");
  await page.reload();
  await click("Sound and effects");
  await expect(page.getByRole("button", { name: "Unmute" })).toBeVisible();
  await expect(page.locator("main")).toHaveClass(/quiet/);
  expect(errors).toEqual([]);
});
