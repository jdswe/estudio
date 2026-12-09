// Reminders when Estudio is closed (#41): the browser subscribes, the subscription is saved
// for the account, and it is removed when the user turns it off or signs out.
const { test, expect } = require("@playwright/test");
const U = "00000000-0000-4000-8000-0000000000b9";

async function setup(page, { calls, permission = "granted", pushService = true }) {
  await page.route("**/auth/v1/settings", (r) => r.fulfill({ json: { external: {} } }));
  await page.route("**/auth/v1/logout", (r) => r.fulfill({ status: 204, body: "" }));
  await page.route("**/rest/v1/items**", (r) => r.fulfill(r.request().method() === "POST" ? { status: 201, body: "" } : { json: [] }));
  await page.route("**/functions/v1/reminders", (r) => { calls.push({ key: true }); r.fulfill({ json: { publicKey: "BPublicKeyFromServer" } }); });
  await page.route("**/rest/v1/push_devices**", (r) => {
    const req = r.request();
    calls.push({ method: req.method(), url: req.url(), body: req.postData() ? JSON.parse(req.postData()) : null, auth: req.headers().authorization });
    r.fulfill({ status: req.method() === "POST" ? 201 : 204, body: "" });
  });
  await page.addInitScript(({ U, permission, pushService }) => {
    if (!sessionStorage.getItem("seeded")) {
      sessionStorage.setItem("seeded", "1");
      localStorage.setItem("es.lang", "es");
      localStorage.setItem("es.owner", U + ":github");
      localStorage.setItem("es.session", JSON.stringify({ access_token: "tok", refresh_token: "r", expires_at: Date.now() + 3600e3, method: "github", user: { id: U, email: "p@example.com", metadata: {}, providers: ["github"] } }));
    }
    // A fake push service: what a real browser gives back, without a network.
    window.__push = { subscribed: null, unsubscribed: 0, options: null };
    const sub = {
      endpoint: "https://push.example.net/send/device-1",
      toJSON: () => ({ endpoint: "https://push.example.net/send/device-1", keys: { p256dh: "B" + "k".repeat(86), auth: "a".repeat(22) } }),
      unsubscribe: async () => { window.__push.unsubscribed++; window.__push.subscribed = null; return true; },
    };
    const pushManager = {
      getSubscription: async () => window.__push.subscribed,
      subscribe: async (o) => {
        // What Brave (push off) and Chromium builds without a push service do.
        if (!pushService) throw new DOMException("Registration failed - push service error", "AbortError");
        window.__push.options = { userVisibleOnly: o.userVisibleOnly, key: Array.from(o.applicationServerKey) };
        window.__push.subscribed = sub; return sub;
      },
    };
    const reg = { pushManager };
    Object.defineProperty(navigator, "serviceWorker", { value: { ready: Promise.resolve(reg), getRegistration: async () => reg, register: async () => reg } });
    window.Notification.requestPermission = async () => permission;
  }, { U, permission, pushService });
}
async function openNotifications(page) {
  await page.goto("/index.html#ajustes");
  await page.locator('[data-action="set-sec"][data-s="notif"]').click();
}

test("turning reminders on subscribes this browser and saves it for the account", async ({ page }) => {
  const calls = [];
  await setup(page, { calls });
  await openNotifications(page);
  await page.locator("#pushToggle").check();
  await expect(page.locator(".toast").last()).toHaveText("Recordatorios activados en este navegador");
  const options = await page.evaluate(() => window.__push.options);
  // The key goes over as bytes, which every browser accepts (#209).
  expect(options).toEqual({ userVisibleOnly: true, key: Array.from(Buffer.from("BPublicKeyFromServer", "base64url")) });
  const save = calls.find((c) => c.method === "POST");
  expect(save.url).toContain("on_conflict=user_id,space,endpoint");
  expect(save.auth).toBe("Bearer tok");
  expect(save.body).toMatchObject({ user_id: U, space: "github", endpoint: "https://push.example.net/send/device-1", lang: "es", auth: "a".repeat(22) });
  expect(save.body.tz).toBeTruthy();
  await page.reload();
  await page.locator('[data-action="set-sec"][data-s="notif"]').click();
  await expect(page.locator("#pushToggle")).toBeChecked();
});

test("turning reminders off removes the subscription", async ({ page }) => {
  const calls = [];
  await setup(page, { calls });
  await openNotifications(page);
  await page.locator("#pushToggle").check();
  await expect(page.locator("#pushToggle")).toBeEnabled();
  await page.locator("#pushToggle").uncheck();
  await expect(page.locator(".toast").last()).toHaveText("Recordatorios desactivados en este navegador");
  const del = calls.find((c) => c.method === "DELETE");
  expect(del.url).toContain("endpoint=eq." + encodeURIComponent("https://push.example.net/send/device-1"));
  expect(del.url).toContain("space=eq.github");
  expect(await page.evaluate(() => window.__push.unsubscribed)).toBe(1);
  expect(await page.evaluate(() => localStorage.getItem("es.push"))).toBeNull();
});

test("if the browser's push service is off, the switch stays off and says why", async ({ page }) => {
  const calls = [];
  await setup(page, { calls, pushService: false });
  await openNotifications(page);
  await page.locator("#pushToggle").click();
  await expect(page.locator(".toast").last()).toContainText("Brave");
  await expect(page.locator(".toast").last()).not.toContainText("conexión");
  await expect(page.locator("#pushToggle")).not.toBeChecked();
  expect(calls.filter((c) => c.method === "POST")).toHaveLength(0);
});

test("if notifications are blocked the switch stays off", async ({ page }) => {
  const calls = [];
  await setup(page, { calls, permission: "denied" });
  await openNotifications(page);
  await page.locator("#pushToggle").click();
  await expect(page.locator(".toast").last()).toBeVisible();
  await expect(page.locator("#pushToggle")).not.toBeChecked();
  expect(calls.filter((c) => c.method === "POST")).toHaveLength(0);
});

test("signing out stops this browser getting that account's reminders", async ({ page }) => {
  const calls = [];
  await setup(page, { calls });
  await openNotifications(page);
  await page.locator("#pushToggle").check();
  await expect(page.locator("#pushToggle")).toBeEnabled();
  await page.evaluate(() => window.Sync.signOut());
  await expect.poll(() => calls.filter((c) => c.method === "DELETE").length).toBe(1);
  expect(calls.find((c) => c.method === "DELETE").auth).toBe("Bearer tok");
  await expect.poll(() => page.evaluate(() => window.__push.unsubscribed)).toBe(1);
});

test.describe("service worker", () => {
  test.use({ serviceWorkers: "allow" });
  test("a push shows the reminder as plain text and only links inside the app", async ({ page, context }) => {
    await context.grantPermissions(["notifications"], { origin: "http://127.0.0.1:4173" });
    await page.goto("/index.html");
    await page.evaluate(() => navigator.serviceWorker.ready);
    const sw = context.serviceWorkers()[0] || await context.waitForEvent("serviceworker");
    const shown = await sw.evaluate(async () => {
      const seen = [];
      // Headless Chromium does not keep shown notifications; record what the handler asks for.
      self.registration.showNotification = async (title, o) => { seen.push({ title, body: o.body, tag: o.tag, url: o.data.url }); };
      const fire = (d) => new Promise((ok) => { const e = new PushEvent("push", { data: JSON.stringify(d) }); self.dispatchEvent(e); setTimeout(ok, 300); });
      await fire({ title: "Clase en 10 min", body: "<b>Física</b> · B2", url: "./#calendario", tag: "c:1" });
      await fire({ title: "x", body: "y", url: "https://evil.example/", tag: "c:2" });
      return seen;
    });
    expect(shown).toEqual([
      { title: "Clase en 10 min", body: "<b>Física</b> · B2", tag: "c:1", url: "./#calendario" },
      { title: "x", body: "y", tag: "c:2", url: "./" },
    ]);
  });
});
