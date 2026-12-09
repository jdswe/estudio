// The privacy policy and terms must be public, readable without signing in, and free of console errors.
const { test, expect } = require("@playwright/test");

for (const page of ["privacy", "terms"]) {
  for (const [lang, heading] of Object.entries(page === "privacy"
    ? { en: "Privacy policy", es: "Política de privacidad", pt: "Política de privacidade" }
    : { en: "Terms of use", es: "Términos de uso", pt: "Termos de uso" })) {
    test(`${page} page in ${lang}`, async ({ page: p }) => {
      const errors = [];
      p.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
      p.on("pageerror", (e) => errors.push(e.message));
      await p.goto(`/${page}.html?lang=${lang}`);
      await expect(p.getByRole("heading", { level: 1, name: heading })).toBeVisible();
      expect(await p.locator("section[lang]:visible").count()).toBe(1);
      await expect(p.locator(".back")).toBeVisible();
      expect(await p.locator(".back").getAttribute("href")).toBe("./");
      expect(errors).toEqual([]);
    });
  }
}

test("sign-in form links to the terms and privacy policy", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => { localStorage.setItem("es.lang", "es"); });
  await page.goto("/#login");
  const legal = page.locator(".auth-legal");
  if (!(await legal.count())) await page.locator('[data-action="landing-auth"]').first().click();
  await expect(page.locator('.auth-legal a[href^="terms.html"]')).toBeVisible();
  await expect(page.locator('.auth-legal a[href^="privacy.html"]')).toBeVisible();
});
