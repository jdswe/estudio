/* Projects feature: kanban boards per project (to do, doing, done) with drag and drop, the project form,
   and links to the project's notes and boards in the library. */
import { T } from "../../core/i18n.js";
import { Q, STATUSES, boards, notes, projById, projTasks, projects, taskStatus } from "../../core/queries.js";
import { Store } from "../../core/store.js";
import { U } from "../../core/util.js";
import { BIT } from "../../shared/ui/bit.js";
import { emptyBox, foot, pageHead, swatches } from "../../shared/ui/components.js";
import { $, $$, LS } from "../../shared/ui/dom.js";
import { ICONS } from "../../shared/ui/icons.js";
import { Shell } from "../../shared/ui/shell.js";
import { SOUND } from "../../shared/ui/sound.js";
import { UI } from "../../shared/ui/ui.js";

const COLORS = U.COLORS;
const celebrate = BIT.celebrate;
const chime = SOUND.chime;
const closeModal = UI.closeModal;
const confirmed = UI.confirmed;
const esc = U.esc;
const icon = ICONS.icon;
const openModal = UI.openModal;
const relDay = U.relDay;
const taskDueMs = Q.taskDueMs;
const toast = UI.toast;

const views = {};

var projSel = LS.getItem("es.proj") || "";

// ---- proyectos (tablero kanban) ----
views.proyectos = function () {
  var ps = projects();
  if (!projById(projSel)) projSel = ps.length ? ps[0].id : "";
  var head = pageHead(T("projects"), T("sub_projects"), '<button class="btn primary" data-action="new-project">' + icon("plus") + T("new_project") + "</button>");
  if (!ps.length) return head + '<div class="card">' + emptyBox("board", T("no_projects")) + '<div style="text-align:center;margin-top:-8px"><button class="btn primary" data-action="new-project">' + icon("plus") + T("new_project") + "</button></div></div>";
  var tabs = '<div class="ptabs">' + ps.map(function (p) {
    var n = projTasks(p.id).filter(function (t) { return !t.data.done; }).length;
    return '<button class="ptab' + (p.id === projSel ? " on" : "") + '" data-action="pick-project" data-id="' + p.id + '"><i class="dot" style="background:' + p.data.color + '"></i>' + esc(p.data.name) + (n ? '<span class="count">' + n + "</span>" : "") + "</button>";
  }).join("") + "</div>";
  var p = projById(projSel), list = projTasks(p.id), done = list.filter(function (t) { return t.data.done; }).length;
  var pct = list.length ? Math.round(done / list.length * 100) : 0;
  var pn = notes().filter(function (n) { return n.data.project === p.id; }), pb = boards().filter(function (b) { return b.data.project === p.id; });
  var info = '<div class="card proj-info"><div class="pi-main"><div class="pi-title"><i class="dot" style="background:' + p.data.color + '"></i><h2>' + esc(p.data.name) + "</h2></div>" +
    (p.data.desc ? '<p class="muted">' + esc(p.data.desc) + "</p>" : "") +
    '<div class="pi-prog"><div class="bar"><i style="width:' + pct + '%"></i></div><span class="small muted">' + T("x_of_y", { a: done, b: list.length }) + " · " + pct + "%</span></div></div>" +
    '<div class="pi-side"><button class="btn ghost small" data-action="proj-notes" data-id="' + p.id + '">' + icon("note") + T("nav_notes") + " · " + pn.length + "</button>" +
    '<button class="btn ghost small" data-action="proj-board" data-id="' + p.id + '">' + icon("pen") + T("nav_board") + " · " + pb.length + "</button>" +
    '<button class="btn ghost small icon-only" data-action="edit-project" data-id="' + p.id + '" title="' + T("edit") + '">' + icon("settings") + "</button></div></div>";
  var cols = STATUSES.map(function (st) {
    var items = list.filter(function (t) { return taskStatus(t) === st; }).sort(function (a, b) { return taskDueMs(a) - taskDueMs(b); });
    return '<div class="kcol" data-drop="' + st + '"><div class="kcol-head"><span class="kdot k-' + st + '"></span><b>' + T("st_" + st) + '</b><span class="count">' + items.length + '</span><span class="spacer"></span>' +
      '<button class="btn ghost small icon-only" data-action="kadd" data-st="' + st + '" title="' + T("tile_task") + '">' + icon("plus") + "</button></div>" +
      '<div class="kcards">' + items.map(kcard).join("") + (items.length ? "" : '<div class="kempty">' + T("drop_here") + "</div>") + "</div></div>";
  }).join("");
  return head + tabs + info + '<div class="kanban">' + cols + "</div>";
};

function kcard(t) {
  var d = t.data, pr = d.prio || 2, st = taskStatus(t), i = STATUSES.indexOf(st);
  var late = !d.done && d.due && taskDueMs(t) < Date.now();
  return '<div class="kcard' + (d.done ? " done" : "") + '" draggable="true" data-drag="' + t.id + '"><div class="kc-t" data-action="edit-task" data-id="' + t.id + '">' + esc(d.title) + "</div>" +
    '<div class="kc-m"><span class="badge prio-' + pr + '">' + T(pr === 3 ? "high" : pr === 1 ? "low" : "medium") + "</span>" + (d.due ? '<span class="' + (late ? "late" : "") + '">' + icon("calendar", "mini") + esc(relDay(d.due)) + (d.time ? " " + d.time : "") + "</span>" : "") +
    '<span class="spacer"></span>' + (i > 0 ? '<button class="kmv" data-action="kmove" data-id="' + t.id + '" data-st="' + STATUSES[i - 1] + '" title="←">' + icon("left") + "</button>" : "") +
    (i < 2 ? '<button class="kmv" data-action="kmove" data-id="' + t.id + '" data-st="' + STATUSES[i + 1] + '" title="→">' + icon("right") + "</button>" : "") + "</div></div>";
}

// Show one project's board.
function openProject(id) { projSel = id; LS.setItem("es.proj", id); Shell.reroute(); if (location.hash !== "#proyectos") location.hash = "#proyectos"; else Shell.render(); }

function moveTask(id, st) {
  var t = Store.get(id); if (!t || taskStatus(t) === st) return;
  Store.patch(id, { status: st, done: st === "done", doneAt: st === "done" ? new Date().toISOString() : "" });
  if (st === "done") { celebrate(); chime("break"); }
  Shell.render();
}

// Drag cards between board columns.
function bindBoardDrag() {
  document.addEventListener("dragstart", function (e) { var c = e.target.closest && e.target.closest("[data-drag]"); if (!c) return; e.dataTransfer.setData("text/plain", c.getAttribute("data-drag")); c.classList.add("dragging"); });
  document.addEventListener("dragend", function (e) { var c = e.target.closest && e.target.closest("[data-drag]"); if (c) c.classList.remove("dragging"); $$(".kcol.over").forEach(function (x) { x.classList.remove("over"); }); });
  document.addEventListener("dragover", function (e) { var col = e.target.closest && e.target.closest("[data-drop]"); if (!col) return; e.preventDefault(); $$(".kcol.over").forEach(function (x) { if (x !== col) x.classList.remove("over"); }); col.classList.add("over"); });
  document.addEventListener("drop", function (e) { var col = e.target.closest && e.target.closest("[data-drop]"); if (!col) return; e.preventDefault(); moveTask(e.dataTransfer.getData("text/plain"), col.getAttribute("data-drop")); });
}

function projectForm(p) {
  var d = p ? p.data : { name: "", desc: "", color: COLORS[projects().length % COLORS.length] };
  openModal("<h2>" + T(p ? "edit_project" : "new_project") + "</h2>" +
    '<label class="f">' + T("name") + '</label><input id="pName" value="' + esc(d.name) + '" placeholder="' + T("project_ph") + '">' +
    '<label class="f">' + T("description") + '</label><textarea id="pDesc" rows="2">' + esc(d.desc || "") + "</textarea>" +
    '<label class="f">' + T("color") + "</label>" + swatches("pColor", d.color) + foot("del-project", p && p.id, "", "save-project"));
}

const actions = {
  "new-project": function (el, id, e) {
    projectForm(null);
  },
  "edit-project": function (el, id, e) {
    projectForm(Store.get(id));
  },
  "pick-project": function (el, id, e) {
    projSel = id; LS.setItem("es.proj", id); Shell.render();
  },
  "save-project": function (el, id, e) {
    var pn = $("#pName").value.trim(); if (!pn) { toast(T("t_need_title")); return; }
    var old = id ? Store.get(id) : null;
    var p = Store.put("project", Object.assign({ order: projects().length }, old ? old.data : {}, { name: pn, desc: $("#pDesc").value.trim(), color: $("#pColor").getAttribute("data-color") }), id || null);
    projSel = p.id; LS.setItem("es.proj", p.id); closeModal(); if (Shell.route() !== "proyectos") location.hash = "#proyectos"; Shell.render();
  },
  "del-project": function (el, id, e) {
    if (!confirmed(el, T("t_del_project"), T("delete"), true)) return;
    projTasks(id).forEach(function (t) { Store.patch(t.id, { project: "" }); });
    Store.remove(id); projSel = ""; closeModal(); Shell.render();
  },
  "kadd": function (el, id, e) {
    Shell.command("tasks.form", null, { project: projSel, status: el.getAttribute("data-st"), due: "" });
  },
  "kmove": function (el, id, e) {
    moveTask(id, el.getAttribute("data-st"));
  },
  "proj-notes": function (el, id, e) {
    var pnotes = notes().filter(function (n) { return n.data.project === id; }); if (pnotes.length) Shell.command("library.open", pnotes[0].id); else Shell.command("library.newNote", { project: id, title: (projById(id) || { data: {} }).data.name || "" });
  },
  "proj-board": function (el, id, e) {
    var pbs = boards().filter(function (b) { return b.data.project === id; }); if (pbs.length) Shell.command("library.open", pbs[0].id); else Shell.command("library.newDoc", "board", { title: (projById(id) || { data: {} }).data.name || "", project: id });
  },
};

bindBoardDrag();

Shell.provide("projects.open", openProject);
Shell.provide("projects.form", projectForm);

const ProjectsFeature = { views, actions };

export { ProjectsFeature };
