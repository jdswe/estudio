/* Tasks feature: the Tasks view (by week, today, by subject), the task form and its actions.
   Other parts of the app open the form through Shell.command("tasks.form", task, preset). */
import { T } from "../../core/i18n.js";
import { Q, STATUSES, notes, projects } from "../../core/queries.js";
import { S, Store } from "../../core/store.js";
import { TIMER as Timer } from "../../core/timer.js";
import { U } from "../../core/util.js";
import { ICS } from "../../core/ics.js";
import { BIT } from "../../shared/ui/bit.js";
import { emptyBox, foot, pageHead, rangeLabel, subjColor, taskRow } from "../../shared/ui/components.js";
import { $ } from "../../shared/ui/dom.js";
import { ICONS } from "../../shared/ui/icons.js";
import { Shell } from "../../shared/ui/shell.js";
import { SOUND } from "../../shared/ui/sound.js";
import { UI } from "../../shared/ui/ui.js";

const addDays = U.addDays;
const celebrate = BIT.celebrate;
const chime = SOUND.chime;
const classes = Q.classes;
const closeModal = UI.closeModal;
const confirmed = UI.confirmed;
const dkey = U.dkey;
const esc = U.esc;
const fmt = U.fmt;
const gcalLink = ICS.gcalLink;
const icon = ICONS.icon;
const openModal = UI.openModal;
const parseDay = U.parseDay;
const relDay = U.relDay;
const tasks = Q.tasks;
const tasksLate = Q.tasksLate;
const tasksOpen = Q.tasksOpen;
const toast = UI.toast;
const weekStart = Q.weekStart;

const views = {};

// Which grouping the Tasks view shows: "semanas", "hoy" or "materias".

var taskFilter = "semanas";

function weekGroups(list) {
  var groups = {}, order = [], thisWeek = dkey(weekStart(dkey()));
  list.forEach(function (t) { var key = t.data.due ? dkey(weekStart(t.data.due)) : "zz"; if (!groups[key]) { groups[key] = []; order.push(key); } groups[key].push(t); });
  order.sort();
  return order.map(function (key) {
    var items = groups[key], pts = items.reduce(function (a, t) { return a + (t.data.points || 0); }, 0), ttl;
    if (key === "zz") ttl = T("no_date");
    else {
      var a = parseDay(key), diff = Math.round((a - parseDay(thisWeek)) / 6048e5);
      ttl = (diff === 0 ? T("this_week") : diff === 1 ? T("next_week") : diff < 0 ? T("overdue") : T("in_weeks", { n: diff })) + '<span class="wk-range">' + rangeLabel(a, addDays(a, 6)) + "</span>";
    }
    var byDay = {}, days = [], subj = {};
    items.forEach(function (t) { var dk = t.data.due || ""; if (!byDay[dk]) { byDay[dk] = []; days.push(dk); } byDay[dk].push(t); if (t.data.subject) subj[t.data.subject] = (subj[t.data.subject] || 0) + 1; });
    days.sort();
    return '<section class="week-group"><div class="wk-head"><h3>' + ttl + '</h3><span class="wk-meta">' + T("n_tasks", { n: items.length }) + (pts ? " · " + pts + " " + T("pts") : "") + "</span></div>" +
      '<div class="row wrap" style="gap:6px">' + Object.keys(subj).map(function (s) { return '<span class="chip"><i class="dot" style="background:' + subjColor(s) + '"></i>' + esc(s) + " · " + subj[s] + "</span>"; }).join("") + "</div>" +
      days.map(function (dk) {
        return '<div class="day-label">' + (dk ? esc(relDay(dk)) + " · " + fmt(parseDay(dk), { weekday: "long", day: "numeric" }) : "") + '</div><div class="list">' +
          byDay[dk].sort(function (x, y) { return (x.data.subject || "").localeCompare(y.data.subject || "") || (y.data.prio || 1) - (x.data.prio || 1); }).map(taskRow).join("") + "</div>";
      }).join("") + "</section>";
  }).join("");
}

views.tareas = function () {
  var k = dkey(), body, open = tasksOpen();
  if (taskFilter === "semanas") body = open.length ? weekGroups(open) : '<div class="card">' + emptyBox("inbox", T("nothing_pending")) + "</div>";
  else if (taskFilter === "hoy") { var l = open.filter(function (t) { return t.data.due && t.data.due <= k; }); body = '<div class="card">' + (l.length ? '<div class="list">' + l.map(taskRow).join("") + "</div>" : emptyBox("check", T("nothing_today"))) + "</div>"; }
  else if (taskFilter === "materias") {
    var by = {}; open.forEach(function (t) { var s = t.data.subject || T("no_subject"); (by[s] = by[s] || []).push(t); });
    body = Object.keys(by).sort().map(function (s) {
      var pts = by[s].reduce(function (a, t) { return a + (t.data.points || 0); }, 0);
      return '<section class="week-group"><div class="wk-head"><h3><i class="dot" style="background:' + subjColor(s) + ';margin-right:8px"></i>' + esc(s) + '</h3><span class="wk-meta">' + T("n_pending", { n: by[s].length }) + (pts ? " · " + pts + " " + T("pts") : "") + '</span></div><div class="list">' + by[s].map(taskRow).join("") + "</div></section>";
    }).join("") || '<div class="card">' + emptyBox("inbox", T("nothing_pending")) + "</div>";
  } else {
    var h = tasks().filter(function (t) { return t.data.done; }).sort(function (a, b) { return (b.data.doneAt || "").localeCompare(a.data.doneAt || ""); }).slice(0, 60);
    body = '<div class="card">' + (h.length ? '<div class="list">' + h.map(taskRow).join("") + "</div>" : emptyBox("check", T("no_done"))) + "</div>";
  }
  var seg = '<div class="seg">' + [["semanas", "by_week"], ["hoy", "today"], ["materias", "by_subject"], ["hechas", "done_f"]].map(function (f) {
    return '<button class="' + (taskFilter === f[0] ? "on" : "") + '" data-action="filter" data-f="' + f[0] + '">' + T(f[1]) + "</button>";
  }).join("") + "</div>";
  return pageHead(T("tasks"), T("sub_tasks", { n: open.length, l: tasksLate().length }), seg + '<button class="btn primary" data-action="new-task">' + icon("plus") + T("tile_task") + "</button>") +
    body + '<button class="fab" data-action="new-task" aria-label="+">' + icon("plus") + "</button>";
};

// [preset] fills a new task (e.g. the project and status of a board column).
function taskForm(t, preset) {
  var d = t ? t.data : Object.assign({ title: "", subject: "", due: dkey(), time: "", prio: 2, notes: "" }, preset || {});
  var subs = {}; tasks().forEach(function (x) { if (x.data.subject) subs[x.data.subject] = 1; }); classes().forEach(function (c) { subs[c.data.name] = 1; });
  openModal("<h2>" + T(t ? "edit_task" : "new_task") + "</h2>" +
    '<label class="f">' + T("what") + '</label><input id="fTitle" value="' + esc(d.title) + '" placeholder="' + T("what_ph") + '">' +
    '<label class="f">' + T((S().mode || "student") === "engineer" ? "area" : "subject") + '</label><input id="fSub" list="subList" value="' + esc(d.subject) + '"><datalist id="subList">' + Object.keys(subs).map(function (s) { return '<option value="' + esc(s) + '">'; }).join("") + "</datalist>" +
    '<div class="grid g2" style="gap:12px"><div><label class="f">' + T("due_date") + '</label><input id="fDue" type="date" value="' + esc(d.due || "") + '"></div><div><label class="f">' + T("time") + '</label><input id="fTime" type="time" value="' + esc(d.time || "") + '"></div></div>' +
    '<label class="f">' + T("priority") + '</label><div class="seg" id="fPrio">' + [[1, "low"], [2, "medium"], [3, "high"]].map(function (p) { return '<button type="button" class="' + ((d.prio || 2) === p[0] ? "on" : "") + '" data-action="prio" data-p="' + p[0] + '">' + T(p[1]) + "</button>"; }).join("") + "</div>" +
    '<div class="grid g2" style="gap:12px"><div><label class="f">' + T("project") + '</label><select id="fProj"><option value="">—</option>' + projects().map(function (p) { return '<option value="' + p.id + '"' + (d.project === p.id ? " selected" : "") + ">" + esc(p.data.name) + "</option>"; }).join("") + "</select></div>" +
    '<div><label class="f">' + T("status") + '</label><select id="fStatus">' + STATUSES.map(function (x) { var cur = d.done ? "done" : d.status || "todo"; return '<option value="' + x + '"' + (cur === x ? " selected" : "") + ">" + T("st_" + x) + "</option>"; }).join("") + "</select></div></div>" +
    '<label class="f">' + T("notes") + '</label><textarea id="fNotes" rows="3">' + esc(d.notes || "") + "</textarea>" +
    foot("del-task", t && t.id, (t && d.url ? '<a class="btn ghost" target="_blank" rel="noopener" href="' + esc(d.url) + '">' + icon("link") + "Canvas</a>" : "") +
      (t && d.due ? '<a class="btn ghost" target="_blank" rel="noopener" href="' + gcalLink(t) + '">' + icon("calendar") + "Google</a>" : ""), "save-task"));
}

const actions = {
  "filter": function (el, id, e) {
    taskFilter = el.getAttribute("data-f"); Shell.render();
  },
  "new-task": function (el, id, e) {
    taskForm(null);
  },
  "edit-task": function (el, id, e) {
    e.stopPropagation(); taskForm(Store.get(id));
  },
  "toggle-task": function (el, id, e) {
    var t = Store.get(id), dn = !t.data.done; Store.patch(id, { done: dn, status: dn ? "done" : "todo", doneAt: dn ? new Date().toISOString() : "" }); if (dn) { celebrate(); chime("break"); } Shell.render();
  },
  "focus-task": function (el, id, e) {
    Timer.st.taskId = id; Timer.setMode("focus"); location.hash = "#foco";
  },
  "save-task": function (el, id, e) {
    var ttl = $("#fTitle").value.trim(); if (!ttl) { toast(T("t_need_title")); return; }
    var pb = $("#fPrio .on"), old = id ? Store.get(id) : null;
    var fst = $("#fStatus") ? $("#fStatus").value : "todo", wasDone = old && old.data.done;
    Store.put("task", Object.assign({}, old ? old.data : { done: false }, { title: ttl, subject: $("#fSub").value.trim(), due: $("#fDue").value, time: $("#fTime").value, prio: pb ? +pb.getAttribute("data-p") : 2, notes: $("#fNotes").value, project: $("#fProj") ? $("#fProj").value : "", status: fst, done: fst === "done", doneAt: fst === "done" ? (wasDone ? old.data.doneAt : new Date().toISOString()) : "" }), id || null);
    closeModal(); Shell.render(); toast(T("t_task_saved"));
  },
  "del-task": function (el, id, e) {
    if (confirmed(el, T("t_del_task"), T("delete"), true)) { Store.remove(id); closeModal(); Shell.render(); }
  },
};

Shell.provide("tasks.form", taskForm);

const TasksFeature = { views, actions };

export { TasksFeature };
