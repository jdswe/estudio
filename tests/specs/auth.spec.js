const { test, expect } = require("@playwright/test");

const SESSION = {
  access_token: "test-token",
  refresh_token: "test-refresh",
  expires_in: 3600,
  user: { id: "00000000-0000-4000-8000-000000000009", email: "ana@example.com", user_metadata: { name: "Ana", lang: "en" } },
};

async function stubSettings(page, external) {
  await page.route("**/auth/v1/settings", (route) => route.fulfill({ json: { external } }));
}

const provider = (page, name) => page.locator(`[data-action="oauth"][data-p="${name}"]`);

async function openAuth(page) {
  await page.goto("/index.html");
  await page.locator('.landing-head [data-action="landing-auth"][data-m="in"]').click();
  await expect(page.locator("#auth")).toBeVisible();
}

test("a signed-out visitor sees the public landing first", async ({ page }) => {
  await page.goto("/index.html");
  await expect(page.locator("#landing")).toBeVisible();
  await expect(page.locator("#auth")).toBeHidden();
  const head = page.locator(".landing-head");
  await expect(head.locator('[data-action="landing-auth"][data-m="in"]')).toBeVisible();
  await expect(head.locator('[data-action="landing-auth"][data-m="up"]')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  await page.locator('#landing [data-action="lang"][data-l="es"]').click();
  await expect(page.locator(".landing-copy h1")).toContainText("Estudia con foco");
  await expect(page.locator('#landing [data-action="lang"][data-l="es"]')).toHaveAttribute("aria-pressed", "true");

  await head.locator('[data-action="landing-auth"][data-m="up"]').click();
  await expect(page.locator("#auth")).toBeVisible();
  await expect(page.locator("#authName")).toBeVisible();
});

test("login keeps unconfigured providers disabled without an availability note", async ({ page }) => {
  await stubSettings(page, { google: false, github: false });
  await openAuth(page);
  const google = provider(page, "google");
  const github = provider(page, "github");

  await expect(google).toBeDisabled();
  await expect(github).toBeDisabled();
  await expect(google).toContainText("In development");
  await expect(page.locator("#authProviderNote")).toHaveCount(0);
  await expect(page.locator(".auth-foot")).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  await page.locator('#auth [data-action="lang"][data-l="es"]').click();
  await expect(google).toContainText("En desarrollo");
  await expect(page.locator("#authProviderNote")).toHaveCount(0);

  await page.locator('#auth [data-action="lang"][data-l="pt"]').click();
  await expect(github).toContainText("Em desenvolvimento");
  await expect(page.locator("#authProviderNote")).toHaveCount(0);
});

test("an enabled provider starts the OAuth flow with PKCE", async ({ page }) => {
  await stubSettings(page, { google: true, github: false });
  let authorize = null;
  // Answer with a stub page instead of aborting: an aborted navigation shows Chromium's
  // error page, which can land after the next goto and interrupt it.
  await page.route("**/auth/v1/authorize**", (route) => { authorize = route.request().url(); return route.fulfill({ contentType: "text/html", body: "<p>provider</p>" }); });
  await openAuth(page);
  const google = provider(page, "google");
  await expect(google).toBeEnabled();
  await expect(provider(page, "github")).toBeDisabled();

  await google.click();
  await expect.poll(() => authorize).not.toBeNull();
  const u = new URL(authorize);
  expect(u.searchParams.get("provider")).toBe("google");
  expect(u.searchParams.get("code_challenge_method")).toBe("s256");
  expect(u.searchParams.get("code_challenge")).toBeTruthy();
  expect(u.searchParams.get("redirect_to")).toBe("http://127.0.0.1:4173/index.html");

  await page.waitForURL(/\/auth\/v1\/authorize/);
  await page.goto("/index.html");
  const saved = await page.evaluate(() => JSON.parse(sessionStorage.getItem("es.oauth")));
  expect(saved.provider).toBe("google");
  expect(saved.verifier.length).toBeGreaterThanOrEqual(43);
});

test("an OAuth callback exchanges the code and opens the app", async ({ page }) => {
  await stubSettings(page, { google: true, github: false });
  await page.route(/\/auth\/v1\/token\?grant_type=pkce/, (route) => route.fulfill({ json: SESSION }));
  await page.route("**/rest/v1/**", (route) => route.fulfill({ json: [] }));
  await page.addInitScript(() => sessionStorage.setItem("es.oauth", JSON.stringify({ provider: "google", verifier: "v".repeat(43) })));

  await page.goto("/index.html?code=abc");
  await expect(page.locator("#app")).toBeVisible();
  await expect(page.locator("#auth")).toBeHidden();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("es.session")).access_token)).toBe("test-token");
  expect(new URL(page.url()).search).toBe("");
});

test("a provider error stays signed out and explains it", async ({ page }) => {
  await stubSettings(page, { google: true, github: false });
  await page.goto("/index.html?error=access_denied&error_description=denied");
  await expect(page.locator("#auth")).toBeVisible();
  await expect(page.locator("#toast")).toHaveText("Sign-in was cancelled.");
  expect(new URL(page.url()).search).toBe("");
});

test("the login scrolls on a short screen and returns to the landing", async ({ page }) => {
  await stubSettings(page, { google: false, github: false });
  await page.setViewportSize({ width: 375, height: 520 });
  await openAuth(page);
  await page.locator("#authEmail").scrollIntoViewIfNeeded();
  await expect(page.locator("#authEmail")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  await page.locator('#auth .back-home').click();
  await expect(page.locator("#landing")).toBeVisible();
  await expect(page.locator("#auth")).toBeHidden();
});

test("Bit follows the pointer with its eyes", async ({ page }) => {
  await page.goto("/index.html");
  const vp = page.viewportSize();
  const eyes = page.locator(".landing-art .eyes-normal, .landing-art .eyes-happy, .landing-art .eyes-focus").first();
  await page.mouse.move(5, 5);
  await expect.poll(() => eyes.getAttribute("transform")).not.toBe(null);
  const first = await eyes.getAttribute("transform");
  await page.mouse.move(vp.width - 5, vp.height - 5);
  await expect.poll(() => eyes.getAttribute("transform")).not.toBe(first);
});

test("the landing footer links to the privacy and terms pages and opens the cookies note", async ({ page }) => {
  await page.goto("/index.html");
  await expect(page.locator('a.legal-chip[href^="privacy.html"]')).toContainText("Privacy");
  await expect(page.locator('a.legal-chip[href^="terms.html"]')).toContainText("Terms");
  await page.locator('.landing-foot [data-action="legal"][data-k="cookies"]').click();
  await expect(page.locator("#modalCard h2")).toHaveText("Cookies");
  await page.locator('#modalCard [data-action="close"]').click();
  await expect(page.locator("#modal")).toBeHidden();
  await page.locator('a.legal-chip[href^="privacy.html"]').click();
  await expect(page.getByRole("heading", { level: 1, name: "Privacy policy" })).toBeVisible();
});

test("the Estudio logo on the sign-in screen returns to the landing", async ({ page }) => {
  await openAuth(page);
  await page.locator(".brand-home:visible").first().click();
  await expect(page.locator(".landing-head")).toBeVisible();
});
