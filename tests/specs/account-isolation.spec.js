// One browser, two accounts: the second never sees or uploads the first one's items (#172).
const { test, expect } = require("@playwright/test");

const A = "00000000-0000-4000-8000-00000000000a";
const B = "00000000-0000-4000-8000-00000000000b";
const item = (id, title) => ({ id, kind: "task", data: { title }, deleted: false, updated_at: "2026-12-01T10:00:00Z" });

async function setup(page, { owner, items, dirty }) {
  const pushed = [];
  await page.route("**/auth/v1/settings", (r) => r.fulfill({ json: { external: {} } }));
  await page.route("**/auth/v1/token?grant_type=password", (r) => r.fulfill({
    json: { access_token: "tb", refresh_token: "rb", expires_in: 3600, user: { id: B, email: "b@example.com", user_metadata: { name: "Bea" } } },
  }));
  await page.route("**/auth/v1/user", (r) => r.fulfill({ json: {} }));
  await page.route("**/rest/v1/items**", (r) => {
    if (r.request().method() === "POST") { pushed.push(...JSON.parse(r.request().postData())); return r.fulfill({ status: 201, body: "" }); }
    return r.fulfill({ json: [] });
  });
  await page.addInitScript(([owner, items, dirty]) => {
    if (sessionStorage.getItem("seeded")) return;
    sessionStorage.setItem("seeded", "1");
    localStorage.setItem("es.lang", "en");
    if (owner) localStorage.setItem("es.owner", owner);
    localStorage.setItem("es.items", JSON.stringify(items));
    localStorage.setItem("es.dirty", JSON.stringify(dirty));
  }, [owner, Object.fromEntries(items.map((x) => [x.id, x])), dirty]);
  await page.goto("/index.html");
  await page.locator('.landing-head [data-action="landing-auth"][data-m="in"]').click();
  await page.fill("#authEmail", "b@example.com");
  await page.fill("#authPw", "not-a-real-password");
  await page.locator("#authSubmit").click();
  return pushed;
}

test("another account's synced items are dropped, never shown or uploaded", async ({ page }) => {
  const pushed = await setup(page, { owner: A, items: [item("a1", "A's secret task")], dirty: {} });
  await expect(page.locator("#auth")).toBeHidden();
  expect(await page.evaluate(() => Object.keys(Store.items))).toEqual([]);
  expect(await page.evaluate(() => localStorage.getItem("es.owner"))).toBe(B + ":email");
  expect(pushed).toEqual([]);
});

test("another account's unsynced edits block the switch", async ({ page }) => {
  const pushed = await setup(page, { owner: A, items: [item("a1", "A's draft")], dirty: { a1: 1 } });
  await expect(page.locator("#toast, .toast").first()).toContainText("pending changes");
  expect(await page.evaluate(() => localStorage.getItem("es.session"))).toBeNull();
  expect(await page.evaluate(() => Object.keys(Store.items))).toEqual(["a1"]);
  expect(pushed).toEqual([]);
});

test("guest items on a fresh browser move into the first account", async ({ page }) => {
  const pushed = await setup(page, { owner: null, items: [item("g1", "Guest task")], dirty: { g1: 1 } });
  await expect(page.locator("#auth")).toBeHidden();
  await expect.poll(() => pushed.map((r) => r.id)).toEqual(["g1"]);
  expect(pushed[0].user_id).toBe(B);
});

test("signing out with unsynced edits keeps them and stays signed in", async ({ page }) => {
  await page.route("**/auth/v1/settings", (r) => r.fulfill({ json: { external: {} } }));
  await page.addInitScript(([B]) => {
    if (sessionStorage.getItem("seeded")) return;
    sessionStorage.setItem("seeded", "1");
    localStorage.setItem("es.lang", "en");
    localStorage.setItem("es.owner", B + ":email");
    localStorage.setItem("es.session", JSON.stringify({ access_token: "tb", refresh_token: "rb", expires_at: Date.now() + 3600e3, user: { id: B, email: "b@example.com", name: "Bea", metadata: {} } }));
    localStorage.setItem("es.items", JSON.stringify({ d1: { id: "d1", kind: "task", data: { title: "Draft" }, deleted: false, updated_at: "2026-12-01T10:00:00Z" } }));
    localStorage.setItem("es.dirty", JSON.stringify({ d1: 1 }));
  }, [B]);
  await page.route("**/rest/v1/items**", (r) => r.abort());
  await page.goto("/index.html#ajustes");
  await page.context().setOffline(true);
  await page.locator('[data-action="logout"]').click();
  await page.click('[data-dlg="yes"]');
  await expect(page.locator("#modalCard")).toContainText("not in the cloud yet: 1");
  await expect(page.locator("#modalCard")).toContainText("offline");
  expect(await page.evaluate(() => localStorage.getItem("es.session"))).not.toBeNull();
  expect(await page.evaluate(() => Object.keys(Store.dirty))).toEqual(["d1"]);
  await page.context().setOffline(false);
});

// #238: a push the server keeps rejecting used to make signing out impossible.
async function signedInWithDraft(page) {
  await page.route("**/auth/v1/settings", (r) => r.fulfill({ json: { external: {} } }));
  await page.route("**/auth/v1/user", (r) => r.fulfill({ json: {} }));
  await page.route("**/auth/v1/logout**", (r) => r.fulfill({ status: 204, body: "" }));
  await page.addInitScript(([B]) => {
    if (sessionStorage.getItem("seeded")) return;
    sessionStorage.setItem("seeded", "1");
    localStorage.setItem("es.lang", "en");
    localStorage.setItem("es.owner", B + ":email");
    localStorage.setItem("es.session", JSON.stringify({ access_token: "tb", refresh_token: "rb", expires_at: Date.now() + 3600e3, user: { id: B, email: "b@example.com", name: "Bea", metadata: {} } }));
    localStorage.setItem("es.reconciled." + B + ":email", "1");
    localStorage.setItem("es.items", JSON.stringify({ d1: { id: "d1", kind: "task", data: { title: "Draft" }, deleted: false, updated_at: "2026-12-01T10:00:00Z" } }));
    // "gone" has no item: it must not block the upload of the rest.
    localStorage.setItem("es.dirty", JSON.stringify({ d1: 1, gone: 1 }));
  }, [B]);
}

test("a rejected upload explains why and lets the user retry or discard (#238)", async ({ page }) => {
  let accept = false;
  const pushed = [];
  await signedInWithDraft(page);
  await page.route("**/rest/v1/items**", (r) => {
    if (r.request().method() !== "POST") return r.fulfill({ json: [] });
    if (!accept) return r.fulfill({ status: 400, body: '{"message":"value too long"}' });
    pushed.push(...JSON.parse(r.request().postData()));
    return r.fulfill({ status: 201, body: "" });
  });
  await page.goto("/index.html#ajustes");
  await page.locator('[data-action="logout"]').click();
  await page.click('[data-dlg="yes"]');
  await expect(page.locator("#modalCard")).toContainText("value too long");
  expect(await page.evaluate(() => Object.keys(Store.dirty))).toEqual(["d1"]);

  // Once the server accepts it, "Try again" uploads the draft and signs out.
  accept = true;
  await page.click('[data-action="logout-retry"]');
  await expect(page.locator("#auth")).toBeVisible();
  expect(pushed.map((r) => r.id)).toContain("d1");
  expect(await page.evaluate(() => localStorage.getItem("es.session"))).toBeNull();
});

test("the user can sign out and discard what never synced (#238)", async ({ page }) => {
  await signedInWithDraft(page);
  await page.route("**/rest/v1/items**", (r) => r.request().method() === "POST" ? r.fulfill({ status: 500, body: "boom" }) : r.fulfill({ json: [] }));
  await page.goto("/index.html#ajustes");
  await page.locator('[data-action="logout"]').click();
  await page.click('[data-dlg="yes"]');
  await page.click('[data-action="logout-discard"]');
  await expect(page.locator("#auth")).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("es.session"))).toBeNull();
  expect(await page.evaluate(() => Object.keys(Store.items))).toEqual([]);
});

test("the same person's Google account never sees their email account's items (#187)", async ({ page }) => {
  const pulls = [];
  await page.route("**/auth/v1/settings", (r) => r.fulfill({ json: { external: { google: true } } }));
  await page.route("**/auth/v1/token?grant_type=pkce", (r) => r.fulfill({ json: {
    access_token: "tg", refresh_token: "rg", expires_in: 3600,
    user: { id: B, email: "b@example.com", user_metadata: {}, app_metadata: { provider: "email", providers: ["email", "google"] } } } }));
  await page.route("**/rest/v1/items**", (r) => {
    if (r.request().method() === "GET") pulls.push(r.request().url());
    return r.request().method() === "POST" ? r.fulfill({ status: 201, body: "" }) : r.fulfill({ json: [] });
  });
  await page.addInitScript(([B]) => {
    if (sessionStorage.getItem("seeded")) return;
    sessionStorage.setItem("seeded", "1");
    localStorage.setItem("es.lang", "en");
    localStorage.setItem("es.owner", B + ":email");
    localStorage.setItem("es.items", JSON.stringify({ e1: { id: "e1", kind: "task", data: { title: "Email account task" }, deleted: false, updated_at: "2026-12-01T10:00:00Z" } }));
    localStorage.setItem("es.dirty", "{}");
    sessionStorage.setItem("es.oauth", JSON.stringify({ provider: "google", verifier: "v".repeat(43) }));
  }, [B]);
  await page.goto("/index.html?code=abc");
  await expect.poll(() => page.evaluate(() => localStorage.getItem("es.owner"))).toBe(B + ":google");
  expect(await page.evaluate(() => Object.keys(Store.items))).toEqual([]);
  expect(pulls.length).toBeGreaterThan(0);
  pulls.forEach((u) => expect(u).toContain("space=eq.google"));
});

test("one item the server rejects no longer blocks the rest of the sync (#243)", async ({ page }) => {
  const pushed = [];
  let pulls = 0;
  await page.route("**/auth/v1/settings", (r) => r.fulfill({ json: { external: {} } }));
  await page.route("**/auth/v1/user", (r) => r.fulfill({ json: {} }));
  await page.route("**/rest/v1/items**", (r) => {
    if (r.request().method() !== "POST") {
      pulls++;
      return r.fulfill({ json: [{ id: "r1", kind: "task", data: { title: "From my phone" }, deleted: false, updated_at: "2026-12-10T10:00:00Z" }] });
    }
    const rows = JSON.parse(r.request().postData());
    if (rows.some((x) => x.id === "big")) {
      return r.fulfill({ status: 400, body: '{"code":"23514","message":"new row for relation \\"items\\" violates check constraint \\"items_data_size\\""}' });
    }
    pushed.push(...rows);
    return r.fulfill({ status: 201, body: "" });
  });
  await page.addInitScript(([B]) => {
    if (sessionStorage.getItem("seeded")) return;
    sessionStorage.setItem("seeded", "1");
    localStorage.setItem("es.lang", "en");
    localStorage.setItem("es.owner", B + ":email");
    localStorage.setItem("es.session", JSON.stringify({ access_token: "tb", refresh_token: "rb", expires_at: Date.now() + 3600e3, user: { id: B, email: "b@example.com", name: "Bea", metadata: {} } }));
    localStorage.setItem("es.reconciled." + B + ":email", "1");
    localStorage.setItem("es.items", JSON.stringify({
      ok1: { id: "ok1", kind: "task", data: { title: "Small task" }, deleted: false, updated_at: "2026-12-01T10:00:00Z" },
      big: { id: "big", kind: "board", data: { title: "Huge board", scene: "x" }, deleted: false, updated_at: "2026-12-01T10:00:00Z" },
    }));
    localStorage.setItem("es.dirty", JSON.stringify({ ok1: 1, big: 1 }));
  }, [B]);
  await page.goto("/index.html#ajustes");

  // The small item uploads, the rejected one stays pending, and the phone's item still arrives.
  await expect.poll(() => pushed.map((r) => r.id)).toEqual(["ok1"]);
  await expect.poll(() => page.evaluate(() => Object.keys(Store.dirty))).toEqual(["big"]);
  await expect.poll(() => page.evaluate(() => !!Store.items.r1)).toBe(true);
  expect(pulls).toBeGreaterThan(0);

  // Signing out names the item that can't upload and why.
  await page.locator('[data-action="logout"]').click();
  await page.click('[data-dlg="yes"]');
  await expect(page.locator("#modalCard .so-stuck")).toContainText("Huge board");
  await expect(page.locator("#modalCard .so-stuck")).toContainText("too big to sync");
  expect(await page.evaluate(() => localStorage.getItem("es.session"))).not.toBeNull();
});
