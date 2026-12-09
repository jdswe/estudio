// Spotify: availability, PKCE start, callback and playback controls (network mocked).
const { test, expect } = require("@playwright/test");
const { seed, open } = require("../helpers");

const CONFIG = 'export const ESTUDIO_CONFIG={supabaseUrl:"https://example.supabase.co",supabaseKey:"test-key",spotifyClientId:"test-client"};';

async function withClientId(page) {
  await page.route("**/config.js*", (route) => route.fulfill({ contentType: "application/javascript", body: CONFIG }));
}

async function openMusic(page) {
  await seed(page);
  await open(page, "inicio");
  await page.click("#tbMusic");
  await expect(page.locator("#musicPanel")).toBeVisible();
}

test("Spotify is explained when it is not configured", async ({ page }) => {
  await openMusic(page);
  await expect(page.locator(".sp-note")).toContainText("not configured");
  await expect(page.locator('[data-action="sp-connect"]')).toHaveCount(0);
});

test("Connect starts the PKCE flow", async ({ page }) => {
  await withClientId(page);
  let authorize = null;
  await page.route("**accounts.spotify.com/authorize**", (route) => { authorize = route.request().url(); return route.abort(); });
  await openMusic(page);
  await page.click('[data-action="sp-connect"]');
  await expect.poll(() => authorize).not.toBeNull();
  const u = new URL(authorize);
  expect(u.searchParams.get("client_id")).toBe("test-client");
  expect(u.searchParams.get("code_challenge_method")).toBe("S256");
  expect(u.searchParams.get("code_challenge")).toBeTruthy();
  expect(u.searchParams.get("state")).toMatch(/^spotify:/);
  expect(u.searchParams.get("redirect_uri")).toMatch(/\/index\.html$/);

  await page.goto("/index.html");
  const saved = await page.evaluate(() => JSON.parse(sessionStorage.getItem("es.spotify.oauth")));
  expect(saved.verifier.length).toBeGreaterThanOrEqual(43);
  expect(saved.state).toMatch(/^spotify:/);
});

test("The callback stores the Spotify tokens and cleans the URL", async ({ page }) => {
  await withClientId(page);
  await page.route("**accounts.spotify.com/api/token", (route) => route.fulfill({ json: { access_token: "acc", refresh_token: "ref", expires_in: 3600 } }));
  await page.addInitScript(() => sessionStorage.setItem("es.spotify.oauth", JSON.stringify({ verifier: "v".repeat(43), state: "spotify:abc" })));

  await page.goto("/index.html?code=xyz&state=spotify:abc");
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem("es.spotify") || "null"));
  expect(stored && stored.access).toBe("acc");
  expect(new URL(page.url()).search).toBe("");
});

test("The panel shows the current track and sends controls", async ({ page }) => {
  await withClientId(page);
  let next = false;
  await page.route("**api.spotify.com/v1/me/player**", (route) => {
    if (route.request().method() === "POST") { next = route.request().url().endsWith("/next"); return route.fulfill({ status: 204 }); }
    return route.fulfill({ json: { is_playing: true, item: { name: "Song", artists: [{ name: "Artist" }] } } });
  });
  await page.addInitScript(() => localStorage.setItem("es.spotify", JSON.stringify({ access: "acc", refresh: "ref", expires: Date.now() + 3600e3 })));
  await openMusic(page);

  await expect(page.locator("#spNow")).toHaveText("Song · Artist");
  await page.click('[data-action="sp-next"]');
  await expect.poll(() => next).toBe(true);
});
