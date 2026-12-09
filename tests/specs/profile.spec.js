// Profile photo and username (#17).
const { test, expect } = require("@playwright/test");
const U = "00000000-0000-4000-8000-0000000000a7";
const SETTINGS_ID = "00000000-0000-4000-8000-000000000001";
// A 2x2 red PNG.
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVR4nGP4z8DAwMDAxMDAwMDAAAANHQEDasKb6QAAAABJRU5ErkJggg==", "base64");

async function signedIn(page, { pushed = [], rows = () => [] } = {}) {
  await page.route("**/auth/v1/settings", (r) => r.fulfill({ json: { external: {} } }));
  await page.route("**/rest/v1/items**", (r) => {
    if (r.request().method() === "POST") { pushed.push(...JSON.parse(r.request().postData())); return r.fulfill({ status: 201, body: "" }); }
    return r.fulfill({ json: r.request().url().includes("select=id") ? [] : rows() });
  });
  await page.addInitScript((U) => {
    if (sessionStorage.getItem("seeded")) return;
    sessionStorage.setItem("seeded", "1");
    localStorage.setItem("es.lang", "en");
    localStorage.setItem("es.owner", U + ":google");
    localStorage.setItem("es.session", JSON.stringify({ access_token: "tok", refresh_token: "r", expires_at: Date.now() + 3600e3, method: "google", user: { id: U, email: "p@example.com", name: "Pat", metadata: {}, providers: ["google"] } }));
    localStorage.setItem("es.items", "{}");
    localStorage.setItem("es.dirty", "{}");
  }, U);
}
const lastSetting = (pushed) => pushed.filter((r) => r.id === SETTINGS_ID).at(-1);
async function openProfile(page) {
  await page.goto("/index.html#ajustes");
  await page.locator('[data-action="set-sec"][data-s="profile"]').click();
}

test("uploading a photo resizes it, stores it in the account's own folder and shows it", async ({ page }) => {
  const pushed = []; let upload = null;
  await signedIn(page, { pushed });
  await page.route("**/storage/v1/object/avatars/**", (r) => {
    upload = { url: r.request().url(), method: r.request().method(), headers: r.request().headers(), size: r.request().postDataBuffer().length };
    r.fulfill({ json: { Key: "avatars/x" } });
  });
  await openProfile(page);
  await page.setInputFiles("#avatarFile", { name: "me.png", mimeType: "image/png", buffer: PNG });
  await expect.poll(() => upload).not.toBeNull();
  expect(upload.method).toBe("POST");
  expect(upload.url).toContain(`/storage/v1/object/avatars/${U}/google.webp`);
  expect(upload.headers.authorization).toBe("Bearer tok");
  expect(upload.headers["x-upsert"]).toBe("true");
  expect(["image/webp", "image/jpeg"]).toContain(upload.headers["content-type"]);
  await expect(page.locator("#hAvatar img")).toHaveAttribute("src", /^data:image\/(webp|jpeg);base64,/);
  await expect(page.locator("#userCard .avatar img")).toHaveAttribute("src", /^data:image\//); // the sidebar is collapsed on small screens
  await expect.poll(() => (lastSetting(pushed) || { data: {} }).data.avatar).toMatch(new RegExp(`^${U}/google\\.webp#\\d+$`));
});

test("a photo set on another device is downloaded with the user's token", async ({ page }) => {
  let auth = null;
  const setting = { id: SETTINGS_ID, user_id: U, space: "google", kind: "setting", deleted: false, updated_at: "2099-01-01T00:00:00Z", data: { avatar: `${U}/google.webp#1` } };
  await signedIn(page, { rows: () => [setting] });
  await page.route(`**/storage/v1/object/authenticated/avatars/${U}/google.webp`, (r) => { auth = r.request().headers().authorization; r.fulfill({ contentType: "image/png", body: PNG }); });
  await page.goto("/index.html#hoy");
  await expect(page.locator("#hAvatar img")).toBeVisible();
  expect(auth).toBe("Bearer tok");
});

test("usernames: format is checked, a taken name is explained, a free one is saved", async ({ page }) => {
  const pushed = []; const asked = [];
  await signedIn(page, { pushed });
  await page.route("**/rest/v1/profiles**", (r) => {
    const body = JSON.parse(r.request().postData());
    asked.push(body);
    if (body.username === "taken_one") return r.fulfill({ status: 409, json: { code: "23505", message: "duplicate key" } });
    return r.fulfill({ status: 201, body: "" });
  });
  await openProfile(page);
  const input = page.locator("#unameIn"), msg = page.locator("#unameMsg"), save = page.locator("#unameForm button");

  await input.fill("ab");
  await save.click();
  await expect(msg).toHaveText(/3 to 20/);
  expect(asked).toHaveLength(0);

  await input.fill("taken_one");
  await save.click();
  await expect(msg).toHaveText("That username is taken.");

  await input.fill("@Pat_Studies");
  await save.click();
  await expect(msg).toHaveText("Username saved");
  expect(asked.at(-1)).toEqual({ user_id: U, space: "google", username: "pat_studies" });
  await expect.poll(() => (lastSetting(pushed) || { data: {} }).data.username).toBe("pat_studies");
  await expect(page.locator("#userCard")).toContainText("@pat_studies");
});

test("without an account there is no photo or username to set", async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem("es.lang", "en"); localStorage.setItem("es.guest", "1"); });
  await page.goto("/index.html#ajustes");
  const sec = page.locator('[data-action="set-sec"][data-s="profile"]');
  if (await sec.count()) await sec.click();
  await expect(page.locator("#avatarFile")).toHaveCount(0);
  await expect(page.locator("#unameIn")).toHaveCount(0);
});
