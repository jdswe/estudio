/* Global search (Ctrl/⌘ K): one box over tasks, events, documents, folders, projects and quick actions,
   with filters, keyboard navigation and highlighted matches. */
import { docIcon } from "../../core/diagrams.js";
import { T } from "../../core/i18n.js";
import { Q, docTitle, docs, folderPath, folders, projects } from "../../core/queries.js";
import { Store } from "../../core/store.js";
import { U } from "../../core/util.js";
import { $ } from "../../shared/ui/dom.js";
import { ICONS } from "../../shared/ui/icons.js";
import { Shell } from "../../shared/ui/shell.js";

const dkey = U.dkey;
const esc = U.esc;
const events = Q.events;
const icon = ICONS.icon;
const relDay = U.relDay;
const tasks = Q.tasks;

// ===================== búsqueda global ⌘K =====================
var Cmd = { open: false, q: "", f: "all", sel: 0, items: [] };

var CMD_FILTERS = [["all", "search"], ["tasks", "tasks"], ["files", "folder"], ["projects", "board"], ["calendar", "calendar"]];

function fold(x) { return String(x || "").toLowerCase().normalize ? String(x || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "") : String(x || "").toLowerCase(); }

function hiTitle(txt, q) {
  if (!q) return esc(txt); var f = fold(txt), i = f.indexOf(fold(q)); if (i < 0) return esc(txt);
  return esc(txt.slice(0, i)) + "<mark>" + esc(txt.slice(i, i + q.length)) + "</mark>" + esc(txt.slice(i + q.length));
}

function cmdSource() {
  var out = [];
  var acts = [
    ["act", "plus", T("cmd_new_task"), "tasks", function () { Shell.command("tasks.form", null); }],
    ["act", "notebook", T("notebook"), "files", function () { Shell.command("library.newDoc", "notebook"); }],
    ["act", "note", T("new_note"), "files", function () { Shell.command("library.newDoc", "note"); }],
    ["act", "workflow", T("diagrams"), "files", function () { location.hash = "#notas"; setTimeout(function () { Shell.command("library.newChooser"); }, 80); }],
    ["act", "board", T("new_project"), "projects", function () { Shell.command("projects.form", null); }],
    ["act", "calendar", T("new_event"), "calendar", function () { Shell.command("calendar.eventForm", null); }],
    ["act", "sparkle", T("cmd_ask_bit"), "all", function () { Shell.command("bit.toggle", true); }],
    ["act", "focus", T("nav_focus"), "all", function () { location.hash = "#foco"; }],
    ["act", "settings", T("nav_settings"), "all", function () { location.hash = "#ajustes"; }]
  ];
  acts.forEach(function (a) { out.push({ g: "act", ic: a[1], t: a[2], f: a[3], run: a[4], badge: T("cmd_action") }); });
  tasks().forEach(function (t) { out.push({ g: "tasks", ic: t.data.done ? "check" : "tasks", t: t.data.title, sub: [t.data.subject, t.data.due ? relDay(t.data.due) : ""].filter(Boolean).join(" · "), f: "tasks", done: t.data.done, badge: T("nav_tasks"), run: function () { location.hash = "#tareas"; setTimeout(function () { Shell.command("tasks.form", Store.get(t.id)); }, 60); } }); });
  docs().forEach(function (x) { var fp = folderPath(x.data.folder).map(function (f) { return f.data.name; }).join(" / "); out.push({ g: "files", ic: docIcon(x), t: docTitle(x), sub: fp, body: x.data.body || x.data.code || "", f: "files", badge: x.kind === "notebook" ? T("notebook") : x.kind === "diagram" ? T("cmd_diagram") : x.kind === "board" ? T("nav_board") : T("note"), run: function () { Shell.command("library.open", x.id); } }); });
  folders().forEach(function (f) { out.push({ g: "files", ic: "folder", t: f.data.name, sub: folderPath(f.data.parent).map(function (p) { return p.data.name; }).join(" / "), f: "files", badge: T("cmd_folder"), run: function () { Shell.command("library.openFolder", f.id); } }); });
  projects().forEach(function (p) { out.push({ g: "projects", ic: "board", t: p.data.name, sub: p.data.desc || "", f: "projects", badge: T("nav_projects"), run: function () { Shell.command("projects.open", p.id); } }); });
  var today = dkey(); events().filter(function (e) { return e.data.date >= today; }).forEach(function (e) { out.push({ g: "calendar", ic: e.data.type === "meeting" ? "users" : "calendar", t: e.data.title, sub: relDay(e.data.date) + " " + e.data.start, f: "calendar", badge: T("nav_cal"), run: function () { location.hash = "#calendario"; setTimeout(function () { Shell.command("calendar.eventForm", Store.get(e.id)); }, 60); } }); });
  return out;
}

function cmdFilter() {
  var q = fold(Cmd.q.trim()), all = cmdSource();
  var list = all.filter(function (x) { return (Cmd.f === "all" || x.f === Cmd.f || (x.g === "act" && x.f === "all" && Cmd.f === "all")) && (!q || fold(x.t).indexOf(q) >= 0 || fold(x.sub).indexOf(q) >= 0 || (x.body && fold(x.body).indexOf(q) >= 0)); });
  if (!q) list = list.filter(function (x) { return x.g === "act" || !x.done; });
  list.sort(function (a, b) { var at = q && fold(a.t).indexOf(q) === 0 ? 0 : 1, bt = q && fold(b.t).indexOf(q) === 0 ? 0 : 1; return at - bt; });
  if (!q) { var acts = list.filter(function (x) { return x.g === "act"; }), rest = list.filter(function (x) { return x.g !== "act"; }).slice(0, 8); list = (Cmd.f === "all" ? acts.slice(0, 6) : acts).concat(rest); }
  return list.slice(0, 40);
}

function cmdDraw() {
  var box = $("#cmdk"); if (!box) return;
  Cmd.items = cmdFilter(); if (Cmd.sel >= Cmd.items.length) Cmd.sel = Math.max(0, Cmd.items.length - 1);
  $(".ck-chips", box).innerHTML = CMD_FILTERS.map(function (f) { return '<button class="ck-chip' + (Cmd.f === f[0] ? " on" : "") + '" data-action="ck-f" data-f="' + f[0] + '">' + icon(f[1]) + T("cmd_f_" + f[0]) + "</button>"; }).join("");
  var q = Cmd.q.trim(), list = $(".ck-list", box), lastG = null;
  if (!Cmd.items.length) {
    list.innerHTML = '<div class="ck-empty"><span class="ck-empty-ic">' + icon("folder") + "</span><b>" + T("cmd_none") + "</b><p>" + T("cmd_none_d") + '</p><div class="row" style="justify-content:center;gap:8px"><button class="btn" data-action="ck-clear">' + T("cmd_clear") + '</button><button class="btn" data-action="ck-newnote">' + icon("plus") + T("new_note") + "</button></div></div>";
    return;
  }
  list.innerHTML = Cmd.items.map(function (x, i) {
    var head = "";
    if (x.g !== lastG) { head = '<div class="ck-g">' + T("cmd_g_" + x.g) + "</div>"; lastG = x.g; }
    return head + '<button class="ck-item' + (i === Cmd.sel ? " on" : "") + (x.done ? " done" : "") + '" data-action="ck-go" data-i="' + i + '">' + icon(x.ic) + '<span class="ck-t">' + hiTitle(x.t || T("untitled"), q) + (x.sub ? '<small>' + hiTitle(x.sub, q) + "</small>" : "") + '</span><span class="ck-badge b-' + x.g + '">' + esc(x.badge) + "</span></button>";
  }).join("");
  var on = $(".ck-item.on", list); if (on) on.scrollIntoView({ block: "nearest" });
}

function cmdOpen(on) {
  Cmd.open = on;
  var box = $("#cmdk");
  if (on && !box) {
    box = document.createElement("div"); box.id = "cmdk"; box.className = "ck-wrap";
    box.innerHTML = '<div class="ck-back" data-action="ck-close"></div><div class="ck" role="dialog" aria-label="' + T("cmd_ph") + '"><div class="ck-in">' + icon("search") + '<input id="ckQ" autocomplete="off" spellcheck="false" placeholder="' + T("cmd_ph") + '"><kbd>' + (/Mac|iPhone|iPad/.test(navigator.platform) ? "⌘" : "Ctrl") + ' K</kbd></div><div class="ck-chips"></div><div class="ck-list"></div>' +
      '<div class="ck-foot"><span><kbd>esc</kbd>' + T("cmd_k_close") + '</span><span class="spacer"></span><span><kbd>↑</kbd><kbd>↓</kbd>' + T("cmd_k_nav") + '</span><span><kbd>↵</kbd>' + T("cmd_k_open") + '</span><span><kbd>tab</kbd>' + T("cmd_k_filter") + "</span></div></div>";
    document.body.appendChild(box);
  }
  if (!box) return;
  box.classList.toggle("hidden", !on);
  if (on) { Cmd.q = ""; Cmd.sel = 0; var inp = $("#ckQ"); inp.value = ""; cmdDraw(); setTimeout(function () { inp.focus(); }, 20); }
}

function cmdRun(i) { var x = Cmd.items[i]; if (!x) return; cmdOpen(false); x.run(); }

function bindSearchEvents() {
  document.addEventListener("input", function (e) { if (e.target.id === "ckQ") { Cmd.q = e.target.value; Cmd.sel = 0; cmdDraw(); } });
  document.addEventListener("keydown", function (e) {
    var k = e.key, typing = /INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || "") || (document.activeElement && document.activeElement.isContentEditable);
    if ((e.ctrlKey || e.metaKey) && k.toLowerCase() === "k") { if (!$("#app") || $("#app").classList.contains("hidden")) return; e.preventDefault(); cmdOpen(!Cmd.open); return; }
    if (!Cmd.open) { if (k === "/" && !typing && $("#app") && !$("#app").classList.contains("hidden")) { e.preventDefault(); cmdOpen(true); } return; }
    if (k === "Escape") { e.preventDefault(); cmdOpen(false); }
    else if (k === "ArrowDown") { e.preventDefault(); Cmd.sel = Math.min(Cmd.sel + 1, Cmd.items.length - 1); cmdDraw(); }
    else if (k === "ArrowUp") { e.preventDefault(); Cmd.sel = Math.max(Cmd.sel - 1, 0); cmdDraw(); }
    else if (k === "Enter") { e.preventDefault(); cmdRun(Cmd.sel); }
    else if (k === "Tab") { e.preventDefault(); var ix = CMD_FILTERS.map(function (f) { return f[0]; }).indexOf(Cmd.f); Cmd.f = CMD_FILTERS[(ix + (e.shiftKey ? CMD_FILTERS.length - 1 : 1)) % CMD_FILTERS.length][0]; Cmd.sel = 0; cmdDraw(); }
  }, true);
}

const actions = {
  "cmdk": function (el, id, e) {
    cmdOpen(true);
  },
  "ck-close": function (el, id, e) {
    cmdOpen(false);
  },
  "ck-f": function (el, id, e) {
    Cmd.f = el.getAttribute("data-f"); Cmd.sel = 0; cmdDraw(); $("#ckQ").focus();
  },
  "ck-go": function (el, id, e) {
    cmdRun(+el.getAttribute("data-i"));
  },
  "ck-clear": function (el, id, e) {
    Cmd.q = ""; $("#ckQ").value = ""; Cmd.f = "all"; cmdDraw(); $("#ckQ").focus();
  },
  "ck-newnote": function (el, id, e) {
    var title = Cmd.q.trim(); cmdOpen(false); Shell.command("library.newDoc", "note", title ? { title: title } : null);
  },
};

bindSearchEvents();

const SearchFeature = { actions };

export { SearchFeature };
