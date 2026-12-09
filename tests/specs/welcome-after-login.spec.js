// Bit's welcome after signing in (#86).
const { test, expect } = require("@playwright/test");
const U = "00000000-0000-4000-8000-0000000000d4";

async function backend(page, { fail = false, name = "Ana<i>x</i>" } = {}) {
  await page.route("**/auth/v1/settings", (r) => r.fulfill({ json: { external: {} } }));
  await page.route("**/auth/v1/token?grant_type=password", (r) => fail
    ? r.fulfill({ status: 400, json: { error_description: "Invalid login credentials" } })
    : r.fulfill({ json: { access_token: "t", refresh_token: "r", expires_in: 3600, user: { id: U, email: "ana@example.com", user_metadata: { name } } } }));
  await page.route("**/auth/v1/user", (r) => r.fulfill({ json: {} }));
  await page.route("**/rest/v1/**", (r) => r.fulfill(r.request().method() === "POST" ? { status: 201, body: "" } : { json: [] }));
}
async function signIn(page) {
  await page.locator('.landing-head [data-action="landing-auth"][data-m="in"]').click();
  await page.fill("#authEmail", "ana@example.com");
  await page.fill("#authPw", "not-a-real-password");
  await page.locator("#authSubmit").click();
}
const lang = (page) => page.addInitScript(() => { if (!sessionStorage.getItem("l")) { sessionStorage.setItem("l", "1"); localStorage.setItem("es.lang", "en"); } });

test("first sign-in greets by name, a later sign-in says welcome back, and the name is escaped", async ({ page }) => {
  await backend(page);
  await lang(page);
  await page.clock.install(); // the welcome stays until skipped
  await page.goto("/index.html");
  await page.keyboard.press("Escape"); // the logged-out greeting (#46)
  await expect(page.locator(".welcome")).toHaveCount(0);
  await signIn(page);
  const w = page.locator(".welcome");
  await expect(w.locator(".welcome-title")).toHaveText("Welcome to Estudio, Ana<i>x</i>! I'm Bit.");
  await expect(w.locator(".welcome-title i")).toHaveCount(0); // shown as text, never as markup
  await w.locator(".welcome-skip").click();
  await expect(w).toHaveCount(0);
  await expect(page.locator("#app")).toBeVisible();

  await page.evaluate(() => window.Sync.signOut());
  await page.goto("/index.html");
  await expect(page.locator(".welcome")).toHaveCount(0); // already greeted in this browser session
  await signIn(page);
  await expect(page.locator(".welcome .welcome-title")).toHaveText("Welcome back, Ana<i>x</i>!");
});

test("a failed sign-in shows no welcome", async ({ page }) => {
  await backend(page, { fail: true });
  await lang(page);
  await page.goto("/index.html");
  await page.keyboard.press("Escape");
  await signIn(page);
  await expect(page.locator("#auth")).toBeVisible();
  await page.waitForTimeout(400);
  await expect(page.locator(".welcome")).toHaveCount(0);
});

test("a restored session is greeted once per browser session, not on reloads or token refresh", async ({ page }) => {
  await backend(page);
  await page.addInitScript((U) => {
    if (sessionStorage.getItem("seeded")) return;
    sessionStorage.setItem("seeded", "1");
    localStorage.setItem("es.lang", "en");
    localStorage.setItem("es.owner", U + ":email");
    localStorage.setItem("es.greeted", JSON.stringify([U + ":email"]));
    localStorage.setItem("es.session", JSON.stringify({ access_token: "t", refresh_token: "r", expires_at: Date.now() + 3600e3, method: "email", user: { id: U, email: "ana@example.com", name: "Ana", metadata: {}, providers: ["email"] } }));
  }, U);
  await page.goto("/index.html");
  await expect(page.locator(".welcome .welcome-title")).toHaveText("Welcome back, Ana!");
  await page.keyboard.press("Enter");
  await expect(page.locator(".welcome")).toHaveCount(0);
  await page.evaluate(() => { window.Sync.session.expires_at = Date.now(); return window.Sync.run(); });
  await page.goto("/index.html#tareas");
  await page.reload();
  await page.waitForTimeout(300);
  await expect(page.locator(".welcome")).toHaveCount(0);
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });
  test("the welcome is still and leaves quickly", async ({ page }) => {
    await backend(page);
    await lang(page);
    await page.clock.install();
    await page.goto("/index.html");
    await page.keyboard.press("Escape");
    await signIn(page);
    const w = page.locator(".welcome");
    await expect(w).toHaveClass(/still/);
    expect(await w.locator(".bot .body").evaluate((el) => getComputedStyle(el).animationName)).toBe("none");
    await page.clock.fastForward(950);
    await expect(w).toHaveCount(0);
  });
});
