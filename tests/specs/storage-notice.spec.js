// One-time storage notice (#185): informs on first visit, never again after "Got it".
const { test, expect } = require("@playwright/test");

test.use({ storageState: { cookies: [], origins: [] } });

test("first visit shows the notice once; Got it hides it for good", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("es.lang", "en"));
  await page.goto("/index.html");
  const n = page.getByRole("region", { name: "Cookies and storage" });
  await expect(n).toBeVisible();
  await expect(n).toContainText("No ads, no tracking");
  await n.getByRole("button", { name: "Got it" }).click();
  await expect(n).toBeHidden();
  await page.reload();
  await page.waitForTimeout(500);
  await expect(page.locator("#storageNotice")).toHaveCount(0);
});

test("Learn more opens the cookies note", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("es.lang", "en"));
  await page.goto("/index.html");
  await page.locator("#storageNotice").getByRole("button", { name: "Learn more" }).click();
  await expect(page.locator("#modalCard h2")).toHaveText("Cookies");
});

test("footer app links are styled like the legal ones", async ({ page }) => {
  await page.goto("/index.html");
  await expect(page.locator('.landing-foot .legal-chip[data-action="landing-auth"]')).toHaveCount(2);
  await expect(page.locator('.landing-foot .legal-chip[data-action="guest"]')).toHaveCount(1);
});
