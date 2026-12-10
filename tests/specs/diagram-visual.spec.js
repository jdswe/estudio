// Visual flowchart editing (#102): edits made on the drawing are saved as Mermaid code.
const { test, expect } = require("@playwright/test");
const { seed, open } = require("../helpers");

async function newFlowchart(page) {
  await seed(page);
  await open(page, "notas");
  await page.locator('[data-action="new-pick"]').first().click();
  await page.click('[data-action="new-diagram"][data-t="flow"]');
  await expect(page.locator("#diagView svg")).toBeVisible({ timeout: 20000 });
  await page.click('[data-action="dg-mode"][data-m="visual"]');
  await expect(page.locator(".dged.visual")).toBeVisible();
  await expect(page.locator('[data-dg-node="B"]')).toBeVisible({ timeout: 20000 });
}

const code = (page) => page.locator("#diagCode").inputValue();

test("build a flowchart on the drawing and save it as code", async ({ page }) => {
  await newFlowchart(page);

  await page.locator('[data-dg-node="B"]').click();
  await expect(page.locator("#dgLabel")).toHaveValue("¿Hay tareas?");
  await page.fill("#dgLabel", "¿Quedan tareas?");
  await page.press("#dgLabel", "Enter");
  await expect.poll(() => code(page)).toContain("B{¿Quedan tareas?}");

  // Next step adds a box connected from the selected one and selects it.
  await page.click('[data-action="dg-next"]');
  await page.fill("#dgLabel", "Revisar (f(x))");
  await page.press("#dgLabel", "Enter");
  await page.selectOption("#dgShape", "round");
  await expect.poll(() => code(page)).toContain('N6("Revisar (f(x))")');
  expect(await code(page)).toContain("B --> N6");
  await expect(page.locator('[data-dg-node="N6"]')).toBeVisible({ timeout: 20000 });

  // Delete removes the box and its arrows.
  await page.locator('[data-dg-node="N6"]').click();
  await page.click('[data-action="dg-del"]');
  await expect.poll(() => code(page)).not.toContain("N6");

  // Back to code: the text is there to edit by hand.
  await page.click('[data-action="dg-mode"][data-m="code"]');
  await expect(page.locator("#diagCode")).toBeVisible();
});

test("lines the editor doesn't understand are kept", async ({ page }) => {
  await newFlowchart(page);
  await page.click('[data-action="dg-mode"][data-m="code"]');
  await page.fill("#diagCode", "flowchart LR\n  subgraph Semana\n    A[Leer] --> B[Practicar]\n  end\n  classDef hot fill:#f96\n  class B hot");
  await page.click('[data-action="dg-mode"][data-m="visual"]');
  await expect(page.locator(".dg-raw")).toBeVisible();
  await expect(page.locator('[data-dg-node="A"]')).toBeVisible({ timeout: 20000 });
  await page.click('[data-action="dg-add"]');
  await expect.poll(() => code(page)).toContain("N3[New step]");
  const out = await code(page);
  for (const line of ["  subgraph Semana", "    A[Leer] --> B[Practicar]", "  end", "  classDef hot fill:#f96", "  class B hot"]) {
    expect(out).toContain(line);
  }
});

test("visual mode is offered only for flowcharts", async ({ page }) => {
  await seed(page);
  await open(page, "notas");
  await page.locator('[data-action="new-pick"]').first().click();
  await page.click('[data-action="new-diagram"][data-t="sequence"]');
  await expect(page.locator('[data-action="dg-mode"][data-m="visual"]')).toBeDisabled();
});
