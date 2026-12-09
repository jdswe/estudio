// Bit chat and the look follow the account across devices (#36).
const { test, expect } = require("@playwright/test");
const U = "00000000-0000-4000-8000-0000000000f1";
const CHAT_ID = "00000000-0000-4000-8000-000000000002";
const SETTINGS_ID = "00000000-0000-4000-8000-000000000001";

async function signedIn(page, { rows = () => [], pushed = [], extra = {} } = {}) {
  await page.route("**/auth/v1/settings", (r) => r.fulfill({ json: { external: {} } }));
  await page.route("**/rest/v1/items**", (r) => {
    if (r.request().method() === "POST") { pushed.push(...JSON.parse(r.request().postData())); return r.fulfill({ status: 201, body: "" }); }
    return r.fulfill({ json: r.request().url().includes("select=id") ? [] : rows() });
  });
  await page.addInitScript(([U, extra]) => {
    if (sessionStorage.getItem("seeded")) return;
    sessionStorage.setItem("seeded", "1");
    localStorage.setItem("es.lang", "en");
    localStorage.setItem("es.owner", U + ":email");
    localStorage.setItem("es.session", JSON.stringify({ access_token: "tok", refresh_token: "r", expires_at: Date.now() + 3600e3, method: "email", user: { id: U, email: "f@example.com", name: "Fay", metadata: {}, providers: ["email"] } }));
    localStorage.setItem("es.items", "{}");
    localStorage.setItem("es.dirty", "{}");
    Object.entries(extra).forEach(([k, v]) => localStorage.setItem(k, v));
  }, [U, extra]);
}

test("a finished Bit turn is synced as the visible conversation only", async ({ page }) => {
  const pushed = [];
  await signedIn(page, { pushed });
  await page.route("**/functions/v1/bit", (r) => r.fulfill({ json: { provider: "groq", stop_reason: "end_turn", content: [{ type: "text", text: "Hi Fay! Ready to plan?" }] } }));
  await page.goto("/index.html#hoy");
  await page.locator('[data-action="bit"]').first().click();
  await page.fill("#bitText", "hello bit");
  await page.locator("#bitSend").click();
  await expect(page.locator("#bitLog")).toContainText("Ready to plan?");

  await expect.poll(() => pushed.filter((r) => r.id === CHAT_ID).length, { timeout: 5000 }).toBeGreaterThan(0);
  const chat = pushed.filter((r) => r.id === CHAT_ID).at(-1);
  expect(chat.kind).toBe("chat");
  expect(chat.data.msgs).toEqual([{ role: "user", text: "hello bit" }, { role: "assistant", text: "Hi Fay! Ready to plan?" }]);
  // The app's context block and anything else sent to the model stays on the device.
  expect(JSON.stringify(chat.data)).not.toContain("Open tasks");
});

test("a chat from another device appears, and clearing it here clears it there", async ({ page }) => {
  const pushed = [];
  const remote = { id: CHAT_ID, user_id: U, space: "email", kind: "chat", deleted: false, updated_at: "2099-01-01T00:00:00Z",
    data: { v: 1, by: "phone", msgs: [{ role: "user", text: "plan my week" }, { role: "assistant", text: "Done: 3 study blocks." }] } };
  await signedIn(page, { pushed, rows: () => [remote] });
  await page.goto("/index.html#hoy");
  await page.locator('[data-action="bit"]').first().click();
  await expect(page.locator("#bitLog")).toContainText("plan my week");
  await expect(page.locator("#bitLog")).toContainText("Done: 3 study blocks.");

  // Bit continues from the synced text: the restored turns go back to the model.
  let sent = null;
  await page.route("**/functions/v1/bit", (r) => { sent = JSON.parse(r.request().postData()); r.fulfill({ json: { provider: "groq", stop_reason: "end_turn", content: [{ type: "text", text: "ok" }] } }); });
  await page.fill("#bitText", "and next week?");
  await page.locator("#bitSend").click();
  await expect.poll(() => sent).not.toBeNull();
  expect(JSON.stringify(sent.messages)).toContain("Done: 3 study blocks.");

  await page.locator('[data-action="bit-clear"]').click();
  await page.locator('.dlg [data-dlg="yes"]').click();
  await expect.poll(() => { const c = pushed.filter((r) => r.id === CHAT_ID).at(-1); return c && c.data.msgs.length; }, { timeout: 5000 }).toBe(0);
});

test("the look comes from the account and changing it syncs", async ({ page }) => {
  const pushed = [];
  const setting = { id: SETTINGS_ID, user_id: U, space: "email", kind: "setting", deleted: false, updated_at: "2099-01-01T00:00:00Z",
    data: { theme: "light", accent: "teal", bg: "grid" } };
  await signedIn(page, { pushed, rows: () => [setting], extra: { "es.theme": "dark", "es.accent": "violet", "es.bg": "dots" } });
  await page.goto("/index.html#hoy");
  const html = page.locator("html");
  await expect(html).toHaveAttribute("data-theme", "light");
  await expect(html).toHaveAttribute("data-accent", "teal");
  await expect(html).toHaveAttribute("data-bg", "grid");

  await page.goto("/index.html#ajustes");
  await page.locator('[data-action="set-sec"][data-s="appearance"]').click();
  await page.locator('[data-action="set-accent"][data-a="pink"]').first().click();
  await expect.poll(() => { const s = pushed.filter((r) => r.id === SETTINGS_ID).at(-1); return s && s.data.accent; }, { timeout: 5000 }).toBe("pink");
});
