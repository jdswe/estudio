// Realtime sync (#40): a change pushed by Supabase Realtime pulls it into the open app.
const { test, expect } = require("@playwright/test");
const U = "00000000-0000-4000-8000-0000000000e1";
const REMOTE = { id: "r1", user_id: U, space: "email", kind: "task", data: { title: "From my phone" }, deleted: false, updated_at: "2099-01-01T10:00:00Z" };

async function signedIn(page, { pullRows }) {
  await page.route("**/auth/v1/settings", (r) => r.fulfill({ json: { external: {} } }));
  await page.route("**/rest/v1/items**", (r) => {
    if (r.request().method() !== "GET") return r.fulfill({ status: 201, body: "" });
    return r.fulfill({ json: r.request().url().includes("select=id") ? [] : pullRows() });
  });
  await page.addInitScript((U) => {
    if (sessionStorage.getItem("seeded")) return;
    sessionStorage.setItem("seeded", "1");
    localStorage.setItem("es.lang", "en");
    localStorage.setItem("es.owner", U + ":email");
    localStorage.setItem("es.session", JSON.stringify({ access_token: "tok", refresh_token: "r", expires_at: Date.now() + 3600e3, method: "email", user: { id: U, email: "e@example.com", name: "Eve", metadata: {}, providers: ["email"] } }));
    localStorage.setItem("es.items", "{}");
    localStorage.setItem("es.dirty", "{}");
  }, U);
}

// A minimal Phoenix/Realtime server: accepts the join, remembers it, lets the test push events.
async function realtime(page) {
  const rt = { joins: [], sockets: [] };
  await page.routeWebSocket(/\/realtime\/v1\/websocket/, (ws) => {
    rt.sockets.push(ws);
    ws.onMessage((raw) => {
      const m = JSON.parse(raw);
      if (m.event === "phx_join") {
        rt.joins.push(m);
        rt.topic = m.topic;
        ws.send(JSON.stringify({ topic: m.topic, event: "phx_reply", ref: m.ref, payload: { status: "ok", response: {} } }));
      }
    });
  });
  rt.push = (record) => rt.sockets.at(-1).send(JSON.stringify({ topic: rt.topic, event: "postgres_changes", ref: null,
    payload: { data: { type: "INSERT", schema: "public", table: "items", record } } }));
  return rt;
}

test("a change from another device shows up without reloading", async ({ page }) => {
  let rows = [];
  await signedIn(page, { pullRows: () => rows });
  const rt = await realtime(page);
  await page.goto("/index.html#tareas");
  await expect.poll(() => rt.joins.length).toBe(1);

  const join = rt.joins[0].payload;
  expect(join.access_token).toBe("tok");
  // Only RLS-checked events, only this user's rows. DELETE is never subscribed.
  expect(join.config.postgres_changes.map((c) => c.event)).toEqual(["INSERT", "UPDATE"]);
  join.config.postgres_changes.forEach((c) => {
    expect(c).toMatchObject({ schema: "public", table: "items", filter: "user_id=eq." + U });
  });

  rows = [REMOTE];
  rt.push(REMOTE);
  await expect(page.getByText("From my phone").first()).toBeVisible({ timeout: 3000 });
});

test("a change in another account of the same person is ignored", async ({ page }) => {
  let pulls = 0;
  await signedIn(page, { pullRows: () => { pulls++; return []; } });
  const rt = await realtime(page);
  await page.goto("/index.html#tareas");
  await expect.poll(() => rt.joins.length).toBe(1);
  await page.waitForTimeout(500);
  const before = pulls;
  rt.push({ ...REMOTE, space: "google" });
  await page.waitForTimeout(1000);
  expect(pulls).toBe(before);
});

test("after the connection drops it reconnects and catches up", async ({ page }) => {
  let rows = [];
  await signedIn(page, { pullRows: () => rows });
  const rt = await realtime(page);
  await page.goto("/index.html#tareas");
  await expect.poll(() => rt.joins.length).toBe(1);

  rows = [REMOTE]; // changed while the socket was down
  await rt.sockets[0].close();
  await expect.poll(() => rt.joins.length, { timeout: 5000 }).toBe(2);
  await expect(page.getByText("From my phone").first()).toBeVisible({ timeout: 3000 });
});

test("signing out closes the realtime connection", async ({ page }) => {
  await signedIn(page, { pullRows: () => [] });
  let closed = false;
  await page.routeWebSocket(/\/realtime\/v1\/websocket/, (ws) => {
    ws.onMessage((raw) => { const m = JSON.parse(raw); if (m.event === "phx_join") ws.send(JSON.stringify({ topic: m.topic, event: "phx_reply", ref: m.ref, payload: { status: "ok" } })); });
    ws.onClose(() => { closed = true; });
  });
  await page.goto("/index.html#tareas");
  await page.waitForTimeout(800);
  await page.evaluate(() => { Store.dirty = {}; Sync.signOut(); });
  await expect.poll(() => closed).toBe(true);
});
