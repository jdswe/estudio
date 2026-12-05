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
