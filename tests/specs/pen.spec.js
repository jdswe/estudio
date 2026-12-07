// Pen input on the notebook canvas: a Wacom-style pen must draw like the mouse.
const { test, expect } = require("@playwright/test");
const { seed, open } = require("../helpers");

async function newNotebook(page) {
  await seed(page);
  await open(page, "notas");
  await page.locator('[data-action="new-pick"]').first().click();
  await page.click('[data-action="new-in"][data-k="notebook"]');
  const canvas = page.locator(".ink-page canvas").first();
  await expect(canvas).toBeVisible();
  return canvas;
}

/** Dispatches a pen gesture (pointer events with pointerType "pen") on the canvas. */
async function penGesture(canvas, from, to, extra = {}) {
  await canvas.evaluate((cv, { from, to, extra }) => {
    const r = cv.getBoundingClientRect();
    const at = (type, x, y, more) => new PointerEvent(type, {
      bubbles: true, cancelable: true, composed: true,
      pointerId: 7, pointerType: "pen", isPrimary: true,
      clientX: r.left + x, clientY: r.top + y, pressure: 0.6, ...more,
    });
    const down = { button: extra.button ?? 0, buttons: extra.buttons ?? 1 };
    cv.dispatchEvent(at("pointerdown", from[0], from[1], down));
    cv.dispatchEvent(at("pointermove", (from[0] + to[0]) / 2, (from[1] + to[1]) / 2, { buttons: down.buttons }));
    cv.dispatchEvent(at("pointermove", to[0], to[1], { buttons: down.buttons }));
    cv.dispatchEvent(at("pointerup", to[0], to[1], { button: down.button, buttons: 0 }));
  }, { from, to, extra });
}

async function notebookStrokes(page) {
  await page.waitForTimeout(800); // inkSave is debounced
  return page.evaluate(() => {
    const items = Object.values(JSON.parse(localStorage.getItem("es.items") || "{}"));
    const nb = items.find((x) => x.kind === "notebook");
    return ((nb && nb.data.pages && nb.data.pages[0].s) || []).length;
  });
}

test("pen draws on the notebook canvas", async ({ page }) => {
  const canvas = await newNotebook(page);
  await penGesture(canvas, [80, 120], [140, 150]);

  await expect(page.locator("body")).toHaveClass(/ink-pen/);
  expect(await notebookStrokes(page)).toBe(1);
});

test("the pen eraser removes a stroke", async ({ page }) => {
  const canvas = await newNotebook(page);
  await penGesture(canvas, [80, 120], [140, 150]);
  expect(await notebookStrokes(page)).toBe(1);

  // The eraser end reports button 5 and the buttons bit 32.
  await penGesture(canvas, [80, 120], [140, 150], { button: 5, buttons: 32 });
  expect(await notebookStrokes(page)).toBe(0);
});
