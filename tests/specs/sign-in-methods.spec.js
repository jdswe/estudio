// Settings says how you signed in and which methods open the same account (#173).
const { test, expect } = require("@playwright/test");
const U = "00000000-0000-4000-8000-0000000000c1";

test("Settings shows the current method and every linked one", async ({ page }) => {
  await page.route("**/auth/v1/settings", (r) => r.fulfill({ json: { external: {} } }));
  await page.route("**/rest/v1/items**", (r) => r.fulfill({ json: [] }));
  await page.addInitScript((U) => {
    localStorage.setItem("es.lang", "en");
    localStorage.setItem("es.owner", U);
    localStorage.setItem("es.session", JSON.stringify({ access_token: "t", refresh_token: "r", expires_at: Date.now() + 3600e3, method: "github",
      user: { id: U, email: "c@example.com", name: "Cy", metadata: {}, providers: ["email", "github", "google"] } }));
  }, U);
  await page.goto("/index.html#ajustes");
  const m = page.locator(".methods");
  await expect(m.locator(".method-chip.on")).toHaveText("GitHub");
  await expect(m.locator(".method-chip:not(.on)")).toHaveText(["Email", "GitHub", "Google"]);
  await expect(m.locator(".methods-note")).toContainText("same account");
});

test("an OAuth sign-in records its provider and the linked methods", async ({ page }) => {
  await page.route("**/auth/v1/settings", (r) => r.fulfill({ json: { external: { google: true } } }));
  await page.route("**/rest/v1/items**", (r) => r.fulfill({ json: [] }));
  await page.route("**/auth/v1/user", (r) => r.fulfill({ json: {} }));
  await page.route("**/auth/v1/token?grant_type=pkce", (r) => r.fulfill({ json: {
    access_token: "t", refresh_token: "r", expires_in: 3600,
    user: { id: U, email: "c@example.com", user_metadata: {}, app_metadata: { provider: "email", providers: ["email", "google"] } } } }));
  await page.addInitScript(() => {
    localStorage.setItem("es.lang", "en");
    sessionStorage.setItem("es.oauth", JSON.stringify({ provider: "google", verifier: "v".repeat(43) }));
  });
  await page.goto("/index.html?code=abc");
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem("es.session") || "{}").method)).toBe("google");
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("es.session")).user.providers)).toEqual(["email", "google"]);
});
