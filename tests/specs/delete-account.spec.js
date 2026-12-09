// Delete account from Settings (#26): typed confirmation, server call, local wipe.
const { test, expect } = require("@playwright/test");
const U = "00000000-0000-4000-8000-0000000000d1";

async function signedIn(page, lang = "en") {
  await page.route("**/auth/v1/settings", (r) => r.fulfill({ json: { external: {} } }));
  await page.route("**/rest/v1/items**", (r) => r.fulfill({ json: [] }));
  await page.addInitScript(([U, lang]) => {
    if (sessionStorage.getItem("seeded")) return;
    sessionStorage.setItem("seeded", "1");
    localStorage.setItem("es.lang", lang);
    localStorage.setItem("es.owner", U + ":email");
    localStorage.setItem("es.session", JSON.stringify({ access_token: "tok", refresh_token: "r", expires_at: Date.now() + 3600e3, method: "email", user: { id: U, email: "d@example.com", name: "Dee", metadata: {}, providers: ["email"] } }));
    localStorage.setItem("es.items", JSON.stringify({ t1: { id: "t1", kind: "task", data: { title: "Mine" }, deleted: false, updated_at: "2026-12-01T10:00:00Z" } }));
    localStorage.setItem("es.dirty", "{}");
  }, [U, lang]);
  await page.goto("/index.html#ajustes");
}

test("deleting needs the typed word, calls the server and wipes this device", async ({ page }) => {
  let call = null;
  await page.route("**/functions/v1/delete-account", (r) => { call = { auth: r.request().headers().authorization, body: JSON.parse(r.request().postData()) }; r.fulfill({ json: { deleted: true } }); });
  await signedIn(page);
  await page.locator('[data-action="delete-account"]').click();
  const go = page.locator("#delGo");
  await expect(go).toBeDisabled();
  await page.fill("#delWord", "delet");
  await expect(go).toBeDisabled();
  await page.fill("#delWord", "delete");
  await expect(go).toBeEnabled();
  await go.click();
  await expect(page.locator("#auth")).toBeVisible();
  expect(call).toEqual({ auth: "Bearer tok", body: { confirm: "DELETE", space: "email" } });
  expect(await page.evaluate(() => [localStorage.getItem("es.session"), localStorage.getItem("es.owner"), Object.keys(Store.items).length])).toEqual([null, null, 0]);
});

test("the confirmation word follows the language", async ({ page }) => {
  await signedIn(page, "es");
  await page.locator('[data-action="delete-account"]').click();
  await page.fill("#delWord", "DELETE");
  await expect(page.locator("#delGo")).toBeDisabled();
  await page.fill("#delWord", "eliminar");
  await expect(page.locator("#delGo")).toBeEnabled();
});

test("a server failure keeps the account and the data", async ({ page }) => {
  await page.route("**/functions/v1/delete-account", (r) => r.fulfill({ status: 500, json: { error: "delete_failed" } }));
  await signedIn(page);
  await page.locator('[data-action="delete-account"]').click();
  await page.fill("#delWord", "DELETE");
  await page.locator("#delGo").click();
  await expect(page.locator("#toast, .toast").first()).toContainText("Couldn't delete");
  await expect(page.locator("#delGo")).toBeEnabled();
  expect(await page.evaluate(() => [!!localStorage.getItem("es.session"), Object.keys(Store.items)])).toEqual([true, ["t1"]]);
});
