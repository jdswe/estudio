const { test, expect } = require("@playwright/test");

test("login keeps social providers disabled without an availability note", async ({ page }) => {
  await page.goto("/index.html");
  await expect(page.locator("#auth")).toBeVisible();
  const google = page.locator('[data-auth-provider="google"]');
  const github = page.locator('[data-auth-provider="github"]');

  await expect(google).toBeDisabled();
  await expect(github).toBeDisabled();
  await expect(google).toContainText("In development");
  await expect(page.locator("#authProviderNote")).toHaveCount(0);
  await expect(page.locator(".auth-foot")).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  await page.locator('[data-action="lang"][data-l="es"]').click();
  await expect(google).toContainText("En desarrollo");
  await expect(page.locator("#authProviderNote")).toHaveCount(0);

  await page.locator('[data-action="lang"][data-l="pt"]').click();
  await expect(github).toContainText("Em desenvolvimento");
  await expect(page.locator("#authProviderNote")).toHaveCount(0);
});
