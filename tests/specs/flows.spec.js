// CRUD through the UI, the in-app delete dialog, the pomodoro and Ctrl+K.
// Runs once (desktop): the layout matrix is covered by smoke.spec.js.
const { test, expect } = require("@playwright/test");
const { seed, watchErrors, open, expectNoXss } = require("../helpers");

test.beforeEach(async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "interactions run once");
  await seed(page);
});

test("task: create, edit and delete with the in-app dialog", async ({ page }) => {
  await open(page, "tareas");
  await page.click('[data-action="new-task"]');
  await page.fill("#fTitle", "Tarea e2e <b>no html</b>");
  await page.fill("#fNotes", "nota creada por el test");
  await page.click('[data-action="save-task"]');
  await expect(page.locator("#view")).toContainText("Tarea e2e <b>no html</b>");

  await page.locator('[data-action="edit-task"]').first().click();
  await expect(page.locator("#fTitle")).toHaveValue("Tarea e2e <b>no html</b>");
  await page.click('[data-action="del-task"]');
  await expect(page.locator(".dlg")).toBeVisible();
  await page.click('[data-dlg="yes"]');
  await expect(page.locator("#view")).not.toContainText("Tarea e2e <b>no html</b>");
});

test("habit: create and delete", async ({ page }) => {
  await open(page, "habitos");
  await page.click('[data-action="new-habit"]');
  await page.fill("#hName", "Hábito e2e");
  await page.click('[data-action="save-habit"]');
  await expect(page.locator("#view")).toContainText("Hábito e2e");

  await page.locator('[data-action="edit-habit"]', { hasText: "Hábito e2e" }).click();
  await page.click('[data-action="del-habit"]');
  await page.click('[data-dlg="yes"]');
  await expect(page.locator("#view")).not.toContainText("Hábito e2e");
});

test("project: create and delete", async ({ page }) => {
  await open(page, "proyectos");
  await page.click('[data-action="new-project"]');
  await page.fill("#pName", "Proyecto e2e");
  await page.click('[data-action="save-project"]');
  await expect(page.locator("#view")).toContainText("Proyecto e2e");

  await page.locator('[data-action="pick-project"]', { hasText: "Proyecto e2e" }).click();
  await page.locator('[data-action="edit-project"]').first().click();
  await page.click('[data-action="del-project"]');
  await page.click('[data-dlg="yes"]');
  await expect(page.locator("#view")).not.toContainText("Proyecto e2e");
});

test("folder and note: create and delete", async ({ page }) => {
  await open(page, "notas");
  await page.locator('[data-action="new-folder"]').first().click();
  await page.fill("#fdName", "Carpeta e2e");
  await page.click('[data-action="save-folder"]');
  await expect(page.locator("#view")).toContainText("Carpeta e2e");

  await page.locator('[data-action="new-pick"]').first().click();
  await page.click('[data-action="new-in"][data-k="note"]');
  await page.click('[data-action="del-note"]');
  await page.click('[data-dlg="yes"]');
});

test("note preview hides only a first heading that matches the file title", async ({ page }) => {
  await open(page, "notas");
  const previews = await page.evaluate(() => ({
    same: window.MD.note("\n## How to Learn C# ##\n\nFirst section", "how to   learn c#.MD"),
    different: window.MD.note("# Another topic\n\nFirst section", "How to Learn C#"),
    stripped: window.MD.stripTitle("\n## How to Learn C# ##\n\nFirst section", "how to learn c#.MD"),
  }));
  expect(previews.same).not.toContain("How to Learn C#");
  expect(previews.same).toContain("First section");
  expect(previews.different).toContain("<h1>Another topic</h1>");
  expect(previews.stripped).toBe("First section");
});

test("opening a note does not repeat its file name in the body", async ({ page }) => {
  await open(page, "notas");
  await page.locator('[data-action="new-pick"]').first().click();
  await page.click('[data-action="new-in"][data-k="note"]');
  await page.fill("#noteTitle", "AI Overview");
  await page.fill("#noteBody", "# AI Overview\n\nContenido real");
  // The editor saves after a debounce; wait for its own confirmation first.
  await expect(page.locator("#noteSaved")).toHaveText("Saved", { timeout: 15000 });
  // Title and body save on separate debounces, so poll until both have landed.
  await expect.poll(() => page.evaluate(() => {
    const items = Object.values(JSON.parse(localStorage.getItem("es.items") || "{}"));
    const n = items.find((x) => x.data.title === "AI Overview");
    return n ? n.data.body : "missing";
  }), { timeout: 15000 }).toBe("Contenido real");

  await page.click('[data-route="inicio"]');
  await page.click('[data-route="notas"]');
  await expect(page.locator("#noteBody")).toHaveValue("Contenido real");
});

test("class and block: create and delete", async ({ page }) => {
  await open(page, "calendario");
  await page.locator('[data-action="new-class"]').first().click();
  await page.fill("#cName", "Clase e2e");
  await page.click('[data-action="save-class"]');
  await expect(page.locator("#view")).toContainText("Clase e2e");

  await page.locator('[data-action="edit-class"]', { hasText: "Clase e2e" }).click();
  await page.click('[data-action="del-class"]');
  await page.click('[data-dlg="yes"]');
  await expect(page.locator("#view")).not.toContainText("Clase e2e");

  await page.locator('[data-action="new-event"]').first().click();
  await page.fill("#eTitle", "Bloque e2e");
  await page.click('[data-action="save-event"]');
  await expect(page.locator("#view")).toContainText("Bloque e2e");

  await page.locator('[data-action="edit-event"]', { hasText: "Bloque e2e" }).click();
  await page.click('[data-action="del-event"]');
  await page.click('[data-dlg="yes"]');
  await expect(page.locator("#view")).not.toContainText("Bloque e2e");
});

test("pomodoro: start, pause and reset", async ({ page }) => {
  await open(page, "foco");
  const time = page.locator("#ringTime");
  await expect(time).toHaveText("25:00");
  await page.click('[data-action="start"]');
  await expect(time).not.toHaveText("25:00", { timeout: 5000 });
  await page.click('[data-action="pause"]');
  const paused = await time.textContent();
  await page.waitForTimeout(1200);
  await expect(time).toHaveText(paused);
  await page.click('[data-action="reset"]');
  await expect(time).toHaveText("25:00");
});

test("Ctrl+K search opens, finds a task and closes with Escape", async ({ page }) => {
  await open(page, "inicio");
  await page.keyboard.press("Control+k");
  await expect(page.locator("#cmdk")).toBeVisible();
  await page.keyboard.type("Bases de datos");
  await expect(page.locator(".ck-item").first()).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("#cmdk")).toBeHidden();
});

test("seeded XSS payloads never run", async ({ page }) => {
  for (const route of ["inicio", "tareas", "notas", "proyectos", "habitos", "calendario"]) await open(page, route);
  await expectNoXss(page);
});
