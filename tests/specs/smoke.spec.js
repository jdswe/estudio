// Every route at 1280, 768 and 375 px: no console errors, no horizontal overflow,
// no raw translation keys and no XSS payload executed.
const { test, expect } = require("@playwright/test");
const { ROUTES, seed, watchErrors, open, expectNoXss } = require("../helpers");

for (const route of ROUTES) {
  test(`route #${route} renders clean`, async ({ page }) => {
    const errors = watchErrors(page);
    await seed(page);
    await open(page, route);

    expect(errors, errors.join("\n")).toEqual([]);

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, "horizontal overflow in px").toBeLessThanOrEqual(1);

    const rawKeys = await page.evaluate(() => {
      const re = /^[a-z][a-z0-9]*(_[a-z0-9]+)+$/;
      return [...document.querySelectorAll("body *")]
        .filter((e) => e.children.length === 0 && e.offsetParent !== null && re.test((e.textContent || "").trim()))
        .map((e) => e.textContent.trim())
        .slice(0, 8);
    });
    expect(rawKeys, "untranslated keys").toEqual([]);

    await expectNoXss(page);
  });
}

test("live radio keeps a single music control in the top bar", async ({ page }) => {
  await page.route("https://www.youtube-nocookie.com/**", (route) => route.abort());
  await seed(page);
  await open(page, "inicio");
  await page.click("#tbMusic");
  await page.click('[data-action="m-play"]');
  await expect(page.locator("#tbMusic")).toHaveClass(/(?:^|\s)on(?:\s|$)/);
  await page.locator('[data-action="m-radio"]').first().click();

  // One control only: the usual equalizer, without the duplicated station pill.
  await expect(page.locator(".h-right #tbMusic")).toHaveCount(1);
  await expect(page.locator(".h-right .radio, .h-right .radio-bar, .h-right .radio-t")).toHaveCount(0);
  await expect(page.locator("#tbMusic")).toHaveClass(/(?:^|\s)on(?:\s|$)/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);

  await page.click('[data-action="radio-stop"]');
  await expect(page.locator("#tbMusic")).not.toHaveClass(/(?:^|\s)on(?:\s|$)/);
});

test("Bit welcome keeps its greeting and reveals the selected background", async ({ page }) => {
  const errors = watchErrors(page);
  await page.clock.install();
  await page.addInitScript(() => localStorage.setItem("es.bg", "grid"));
  await page.goto("/index.html");

  const welcome = page.locator(".welcome");
  await expect(welcome).toBeVisible();
  await expect(welcome.locator(".welcome-title")).toContainText("Bit");
  await expect(welcome.locator(".bot")).toHaveClass(/happy/);
  await expect(welcome.locator(".wave-arm")).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-bg", "grid");
  expect(await page.locator(".bg-layer").evaluate((el) => getComputedStyle(el).display)).toBe("block");
  expect(await welcome.evaluate((el) => getComputedStyle(el).backgroundImage)).toContain("linear-gradient");

  await page.keyboard.press("Enter");
  await page.clock.fastForward(350);
  await expect(welcome).toHaveCount(0);
  await page.reload();
  await expect(page.locator(".welcome")).toHaveCount(0);
  expect(errors, errors.join("\n")).toEqual([]);
});
