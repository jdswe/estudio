// Shared helpers: a realistic seeded account with long names, XSS payloads and Markdown.
const { expect } = require("@playwright/test");

const ROUTES = ["inicio", "foco", "tareas", "calendario", "proyectos", "notas", "habitos", "ajustes"];

/** Seeds localStorage before the app loads, and marks the Bit welcome as seen. */
async function seed(page) {
  await page.addInitScript(() => {
    const items = {};
    const add = (kind, data, fixedId) => {
      const id = fixedId || (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2));
      items[id] = { id, kind, data, deleted: false, updated_at: new Date().toISOString() };
      return id;
    };
    const today = new Date().toISOString().slice(0, 10);
    const weekday = new Date().getDay();
    add("setting", { name: "Ana", goal: 8, focus: 25, short: 5, long: 15, longEvery: 4, dayFrom: 7, dayTo: 23 }, "00000000-0000-4000-8000-000000000001");
    add("task", { title: "Tarea " + "muy larga ".repeat(12) + "final", subject: "Bases de datos", due: today, time: "", prio: 3, notes: "notas", done: false, project: "", status: "todo", url: "", doneAt: "" });
    add("task", { title: '<img src=x onerror="window.__xss=1">', subject: "XSS", due: "", time: "", prio: 2, notes: "", done: false, project: "", status: "todo", url: "", doneAt: "" });
    add("habit", { name: "Hábito con un nombre bastante largo para ver si rompe el layout en móvil", icon: "📖", order: 0, log: {} });
    add("habit", { name: '<b onmouseover="window.__xss=2">Hover</b>', icon: "💧", order: 1, log: {} });
    add("project", { name: "Proyecto final de ingeniería de software con nombre largo", desc: '<svg onload="window.__xss=3">', color: "#7c6cff" });
    const f1 = add("folder", { name: "Semestre 5", parent: "" });
    const f2 = add("folder", { name: "Bases de datos", parent: f1 });
    add("note", {
      title: "Nota con Markdown",
      body: "# Título\n\n- [ ] tarea\n\n**negrita** y `código`\n\n[x](javascript:window.__xss=4)\n\n<img src=x onerror=window.__xss=5>\n\n| a | b |\n| --- | --- |\n| 1 | 2 |",
      folder: f2, pinned: true, project: "", code: "",
    });
    add("note", { title: "<script>window.__xss=6</script>", body: "cuerpo", folder: "", pinned: false, project: "", code: "" });
    add("class", { name: "Bases de datos avanzadas", day: weekday, start: "08:00", end: "10:00", room: "Lab 204", teacher: "Ing. Pérez", color: "#7c6cff" });
    add("class", { name: "Cálculo III", day: (weekday + 2) % 7, start: "14:00", end: "16:00", room: "", teacher: "", color: "#22c55e" });
    add("event", { title: "Reunión de grupo", type: "meeting", date: today, start: "11:00", end: "12:00", color: "#f97316", notes: "proyecto", link: "" });
    add("session", { day: today, at: new Date().toISOString(), minutes: 25, mode: "focus", taskId: "", subject: "Bases de datos" });
    localStorage.setItem("es.items", JSON.stringify(items));
    localStorage.setItem("es.dirty", "{}");
    localStorage.setItem("es.guest", "1");
    sessionStorage.setItem("es.welcomed", "1");
  });
}

/** Collects console errors and uncaught exceptions for a page. */
function watchErrors(page) {
  const errors = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push(e.message));
  return errors;
}

async function open(page, route) {
  await page.goto(`/index.html#${route}`);
  await page.waitForSelector("#app:not(.hidden), #auth:not(.hidden)");
  await page.waitForTimeout(400);
}

/** The XSS payloads must never run. */
async function expectNoXss(page) {
  expect(await page.evaluate(() => window.__xss)).toBeUndefined();
}

module.exports = { ROUTES, seed, watchErrors, open, expectNoXss };
