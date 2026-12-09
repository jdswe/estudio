/* What Bit knows and can do: the context about the user's day sent with each message, and the tools
   the model can call (create tasks, events, projects, notes, folders, diagrams; mark tasks done...). */
import { DIAGRAMS } from "../../core/diagrams.js";
import { I18N, T } from "../../core/i18n.js";
import { Q, docTitle, docs, folderPath, folders, notes, projById, projects, taskStatus } from "../../core/queries.js";
import { S, Store } from "../../core/store.js";
import { U } from "../../core/util.js";
import { BIT } from "../../shared/ui/bit.js";
import { Shell } from "../../shared/ui/shell.js";

const COLORS = U.COLORS;
const addDays = U.addDays;
const classes = Q.classes;
const dkey = U.dkey;
const events = Q.events;
const firstName = BIT.firstName;
const fmt = U.fmt;
const fromMin = U.fromMin;
const hm = U.hm;
const relDay = U.relDay;
const tasks = Q.tasks;
const tasksOpen = Q.tasksOpen;
const toMin = U.toMin;

function bitContext() {
  var now = new Date(), lines = [];
  lines.push("Today: " + dkey() + " (" + fmt(now, { weekday: "long" }) + "), time " + hm(now) + ", time zone " + (Intl.DateTimeFormat().resolvedOptions().timeZone || "") + ". App language: " + I18N.lang + ". Mode: " + (S().mode || "student") + "." + (firstName() ? " The user is called " + firstName() + ": call them that." : ""));
  var open = tasksOpen().slice(0, 120);
  lines.push("Open tasks (" + open.length + "):");
  open.forEach(function (t) { var d = t.data, p = projById(d.project); lines.push("- id=" + t.id + " | " + d.title + (d.due ? " | due " + d.due + (d.time ? " " + d.time : "") : "") + (d.subject ? " | subject " + d.subject : "") + (p ? " | project " + p.data.name : "") + " | " + taskStatus(t) + " | prio " + (d.prio || 2)); });
  var ps = projects(); if (ps.length) lines.push("Projects: " + ps.map(function (p) { return p.data.name; }).join("; "));
  var dd = docs().slice(0, 150);
  if (dd.length) { lines.push("Documents (" + dd.length + "), use read_note to see a note's content:"); dd.forEach(function (x) { var fp = folderPath(x.data.folder).map(function (f) { return f.data.name; }).join("/"); lines.push("- id=" + x.id + " | " + x.kind + (x.kind === "diagram" ? ":" + (x.data.type || "") : "") + " | " + docTitle(x) + (fp ? " | folder " + fp : "")); }); }
  var fs = folders(); if (fs.length) lines.push("Folders: " + fs.map(function (f) { return folderPath(f.id).map(function (x) { return x.data.name; }).join("/"); }).join("; "));
  var subj = {}; tasks().forEach(function (t) { if (t.data.subject) subj[t.data.subject] = 1; }); classes().forEach(function (c) { subj[c.data.name] = 1; });
  if (Object.keys(subj).length) lines.push("Subjects: " + Object.keys(subj).join("; "));
  var cl = classes(); if (cl.length) lines.push("Weekly classes: " + cl.map(function (c) { return c.data.name + " " + ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][c.data.day] + " " + c.data.start + "-" + c.data.end; }).join("; "));
  var a = dkey(), b = dkey(addDays(new Date(), 14)), evs = events().filter(function (e) { return e.data.date >= a && e.data.date <= b; }).sort(function (x, y) { return (x.data.date + x.data.start).localeCompare(y.data.date + y.data.start); });
  if (evs.length) lines.push("Calendar next 14 days: " + evs.map(function (e) { return e.data.date + " " + e.data.start + "-" + e.data.end + " " + e.data.title + " (" + (e.data.type || "study") + ")"; }).join("; "));
  return "<context>\n" + lines.join("\n") + "\n</context>";
}

// --- aplicar las acciones que pide el modelo ---
function projByName(name, create) {
  if (!name) return ""; var n = name.trim().toLowerCase();
  var p = projects().filter(function (x) { return (x.data.name || "").trim().toLowerCase() === n; })[0];
  if (!p && create) p = Store.put("project", { name: name.trim(), desc: "", color: COLORS[projects().length % COLORS.length], order: projects().length });
  return p ? p.id : "";
}

function folderByPath(path) {
  if (!path) return ""; var parent = "";
  String(path).split("/").map(function (x) { return x.trim(); }).filter(Boolean).forEach(function (name) {
    var f = folders().filter(function (x) { return (x.data.parent || "") === parent && (x.data.name || "").toLowerCase() === name.toLowerCase(); })[0];
    if (!f) f = Store.put("folder", { name: name, parent: parent });
    parent = f.id;
  });
  return parent;
}

var DATE_RE = /^\d{4}-\d{2}-\d{2}$/, TIME_RE = /^\d{2}:\d{2}$/;

function applyTool(name, inp) {
  inp = inp || {};
  function str(v) { return typeof v === "string" ? v.trim() : ""; }
  switch (name) {
    case "create_task":
      if (!str(inp.title)) return { ok: false, msg: "title is required" };
      var st = inp.status === "doing" ? "doing" : "todo";
      var t = Store.put("task", { title: str(inp.title), subject: str(inp.subject), due: DATE_RE.test(inp.due) ? inp.due : "", time: TIME_RE.test(inp.time) ? inp.time : "", prio: [1, 2, 3].indexOf(inp.priority) >= 0 ? inp.priority : 2, notes: str(inp.notes), project: projByName(str(inp.project), true), status: st, done: false });
      return { ok: true, msg: "created task id=" + t.id, card: { ic: "tasks", t: T("bit_task"), s: t.data.title + (t.data.due ? " · " + relDay(t.data.due) + (t.data.time ? " " + t.data.time : "") : ""), href: "#tareas" } };
    case "update_task": case "complete_task":
      var x = Store.get(str(inp.id)); if (!x || x.kind !== "task") return { ok: false, msg: "no task with that id" };
      var ch = {};
      if (name === "complete_task" || inp.status === "done") { ch.done = true; ch.status = "done"; ch.doneAt = new Date().toISOString(); }
      else if (inp.status) { ch.status = inp.status; ch.done = false; ch.doneAt = ""; }
      if (str(inp.title)) ch.title = str(inp.title);
      if (typeof inp.due === "string") ch.due = DATE_RE.test(inp.due) ? inp.due : "";
      if (typeof inp.time === "string") ch.time = TIME_RE.test(inp.time) ? inp.time : "";
      if (typeof inp.subject === "string") ch.subject = str(inp.subject);
      if ([1, 2, 3].indexOf(inp.priority) >= 0) ch.prio = inp.priority;
      if (typeof inp.project === "string") ch.project = projByName(str(inp.project), true);
      if (typeof inp.notes === "string") ch.notes = inp.notes;
      Store.patch(x.id, ch);
      return { ok: true, msg: "updated", card: { ic: ch.done ? "check" : "tasks", t: T(ch.done ? "bit_done" : "bit_updated"), s: Store.get(x.id).data.title, href: "#tareas" } };
    case "create_event":
      if (!str(inp.title) || !DATE_RE.test(inp.date) || !TIME_RE.test(inp.start)) return { ok: false, msg: "title, date (YYYY-MM-DD) and start (HH:MM) are required" };
      var end = TIME_RE.test(inp.end) && toMin(inp.end) > toMin(inp.start) ? inp.end : fromMin(Math.min(toMin(inp.start) + 60, 1439));
      var ty = ["meeting", "study", "busy", "personal"].indexOf(inp.type) >= 0 ? inp.type : "study";
      var ev = Store.put("event", { title: str(inp.title), type: ty, date: inp.date, start: inp.start, end: end, color: ty === "meeting" ? COLORS[4 % COLORS.length] : COLORS[0], notes: str(inp.notes), link: /^https?:\/\//.test(str(inp.link)) ? str(inp.link) : "" });
      return { ok: true, msg: "created event id=" + ev.id, card: { ic: ty === "meeting" ? "users" : "calendar", t: T(ty === "meeting" ? "meeting" : "bit_event"), s: ev.data.title + " · " + relDay(ev.data.date) + " " + ev.data.start, href: "#calendario" } };
    case "create_project":
      if (!str(inp.name)) return { ok: false, msg: "name is required" };
      var pid = projByName(str(inp.name), true); if (str(inp.description)) Store.patch(pid, { desc: str(inp.description) });
      return { ok: true, msg: "project id=" + pid, card: { ic: "board", t: T("bit_project"), s: str(inp.name), href: "#proyectos", pid: pid } };
    case "create_note":
      if (!str(inp.title)) return { ok: false, msg: "title is required" };
      var nt = Store.put("note", { title: str(inp.title), body: typeof inp.body === "string" ? inp.body : "", folder: folderByPath(str(inp.folder)), project: projByName(str(inp.project), false), pinned: false });
      return { ok: true, msg: "created note id=" + nt.id, card: { ic: "note", t: T("bit_note"), s: nt.data.title + (inp.folder ? " · " + inp.folder : ""), doc: nt.id } };
    case "create_folder":
      var fid = folderByPath(str(inp.path)); if (!fid) return { ok: false, msg: "path is required" };
      Shell.command("library.revealFolder", fid);
      return { ok: true, msg: "folder id=" + fid, card: { ic: "folder", t: T("bit_folder"), s: str(inp.path), href: "#notas" } };
    case "create_diagram":
      var dty = DIAGRAMS[inp.type] ? inp.type : "flow"; if (!str(inp.title) || !str(inp.code)) return { ok: false, msg: "title and code are required" };
      var dg = Store.put("diagram", { title: str(inp.title), type: dty, code: String(inp.code), folder: folderByPath(str(inp.folder)), project: projByName(str(inp.project), false) });
      return { ok: true, msg: "created diagram id=" + dg.id, card: { ic: DIAGRAMS[dty].ic, t: T("bit_diagram"), s: dg.data.title + (inp.folder ? " · " + inp.folder : ""), doc: dg.id } };
    case "read_note":
      var rn = Store.get(str(inp.id)); if (!rn || ["note", "diagram", "board"].indexOf(rn.kind) < 0) return { ok: false, msg: "no document with that id" };
      if (rn.kind === "board") return { ok: true, msg: "whiteboard '" + docTitle(rn) + "' (drawing, no text)" };
      return { ok: true, msg: (rn.kind === "diagram" ? "Mermaid code:\n" + (rn.data.code || "") : String(rn.data.body || "")).slice(0, 12000) };
    case "update_note":
      var un = Store.get(str(inp.id)); if (!un || ["note", "diagram"].indexOf(un.kind) < 0) return { ok: false, msg: "no note or diagram with that id" };
      var uc = {};
      if (str(inp.title)) uc.title = str(inp.title);
      if (typeof inp.folder === "string") uc.folder = folderByPath(str(inp.folder));
      if (un.kind === "diagram" && typeof inp.body === "string") uc.code = inp.body;
      else if (typeof inp.body === "string") uc.body = inp.mode === "append" ? (un.data.body || "").replace(/\s*$/, "") + "\n\n" + inp.body : inp.body;
      Store.patch(un.id, uc); if (Shell.command("library.current") === un.id && Shell.route() === "notas") Shell.render();
      return { ok: true, msg: "updated", card: { ic: "pen", t: T("bit_updated"), s: docTitle(Store.get(un.id)), doc: un.id } };
  }
  return { ok: false, msg: "unknown tool" };
}

export { DATE_RE, TIME_RE, applyTool, bitContext, folderByPath, projByName };
