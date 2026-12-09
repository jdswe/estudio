// The page's Content Security Policy must allow everything the app really connects to (#206).
// Unlike realtime.spec.js, the socket is not routed here, so CSP applies. Tests resolve
// *.supabase.co to a closed local port, so the connection then fails harmlessly.
const { test, expect } = require("@playwright/test");
const U = "00000000-0000-4000-8000-0000000000e6";

test("the live sync socket is allowed by the CSP", async ({ page }) => {
  const violations = [];
  page.on("console", (m) => { if (/Content Security Policy/i.test(m.text())) violations.push(m.text()); });
  const sockets = [];
  page.on("websocket", (ws) => sockets.push(ws.url()));
  await page.route("**/auth/v1/settings", (r) => r.fulfill({ json: { external: {} } }));
  await page.route("**/rest/v1/**", (r) => r.fulfill(r.request().method() === "POST" ? { status: 201, body: "" } : { json: [] }));
  await page.addInitScript((U) => {
    localStorage.setItem("es.lang", "en");
    localStorage.setItem("es.owner", U + ":email");
    localStorage.setItem("es.session", JSON.stringify({ access_token: "t", refresh_token: "r", expires_at: Date.now() + 3600e3, method: "email", user: { id: U, email: "c@example.com", metadata: {}, providers: ["email"] } }));
    sessionStorage.setItem("es.welcomed", "1");
  }, U);
  await page.goto("/index.html");
  await expect.poll(() => sockets.length, { timeout: 10_000 }).toBeGreaterThan(0);
  expect(sockets[0]).toMatch(/^wss:\/\/[a-z0-9]+\.supabase\.co\/realtime\/v1\/websocket/);
  expect(violations).toEqual([]);
});

test("the CSP allows the Supabase socket host and nothing broader", async ({ page }) => {
  await page.goto("/index.html");
  const csp = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute("content");
  const connect = csp.split(";").map((d) => d.trim()).find((d) => d.startsWith("connect-src")).split(/\s+/);
  expect(connect).toContain("wss://whzqwozmgsrcoqfleprd.supabase.co");
  expect(connect.filter((s) => /^wss?:/.test(s))).toEqual(["wss://whzqwozmgsrcoqfleprd.supabase.co"]);
  expect(connect).not.toContain("*");
});
