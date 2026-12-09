/* Read-only queries over the local store: tasks, classes, events, sessions and habits.
   Exports Q, the board STATUSES and the project/note/board queries. */
import { T } from "./i18n.js";
import { S, Store } from "./store.js";
import { U } from "./util.js";

var dkey = U.dkey, parseDay = U.parseDay, addDays = U.addDays, toMin = U.toMin, fromMin = U.fromMin, COLORS = U.COLORS;
function tasks() { return Store.list("task"); }
function taskDueMs(t) { return t.data.due ? parseDay(t.data.due).getTime() + toMin(t.data.time || "23:59") * 60000 : Infinity; }
function tasksOpen() { return tasks().filter(function (t) { return !t.data.done; }).sort(function (a, b) { return taskDueMs(a) - taskDueMs(b) || (b.data.prio || 1) - (a.data.prio || 1); }); }
function tasksLate() { var n = Date.now(); return tasksOpen().filter(function (t) { return taskDueMs(t) < n; }); }
function tasksToday() { var k = dkey(), n = Date.now(); return tasksOpen().filter(function (t) { return t.data.due === k && taskDueMs(t) >= n; }); }
function weekStart(k) { var d = parseDay(k); return addDays(d, -((d.getDay() + 6) % 7)); }
function tasksThisWeek() { var a = dkey(weekStart(dkey())), b = dkey(addDays(weekStart(dkey()), 6)); return tasksOpen().filter(function (t) { return t.data.due && t.data.due >= a && t.data.due <= b; }); }
function classes() { return Store.list("class").sort(function (a, b) { return a.data.day - b.data.day || toMin(a.data.start) - toMin(b.data.start); }); }
function events() { return Store.list("event"); }
function dayBlocks(k) { // clases semanales + bloques fijados
  var wd = parseDay(k).getDay(), out = [];
  classes().forEach(function (c) { if (c.data.day === wd) out.push({ id: c.id, kind: "class", title: c.data.name, sub: c.data.room || "", s: toMin(c.data.start), e: toMin(c.data.end), color: c.data.color || COLORS[0] }); });
  events().forEach(function (ev) { if (ev.data.date === k) out.push({ id: ev.id, kind: "event", type: ev.data.type || "study", title: ev.data.title, sub: ev.data.notes || "", s: toMin(ev.data.start), e: toMin(ev.data.end), color: ev.data.color || COLORS[1] }); });
  return out.sort(function (a, b) { return a.s - b.s || b.e - a.e; });
}
function nextItem() {
  var now = new Date(), nowMin = now.getHours() * 60 + now.getMinutes(), best = null;
  for (var i = 0; i < 8 && !best; i++) {
    var k = dkey(addDays(now, i));
    dayBlocks(k).forEach(function (b) {
      var isNow = i === 0 && b.s <= nowMin && b.e > nowMin;
      if (i === 0 && b.e <= nowMin) return;
      var inMin = i * 1440 + b.s - nowMin;
      if (!best || inMin < best.inMin) best = { title: b.title, inMin: inMin, now: isNow, start: fromMin(b.s), end: fromMin(b.e), day: k, id: b.id, sub: b.sub };
    });
  }
  return best;
}
function freeSlots(k) {
  var s = S(), from = s.dayFrom * 60, to = s.dayTo * 60, busy = dayBlocks(k), out = [], cur = from;
  if (k < dkey()) return [];
  if (k === dkey()) { var n = new Date(); cur = Math.max(cur, Math.ceil((n.getHours() * 60 + n.getMinutes()) / 15) * 15); }
  busy.forEach(function (b) { if (b.s > cur) out.push([cur, Math.min(b.s, to)]); cur = Math.max(cur, b.e); });
  if (cur < to) out.push([cur, to]);
  return out.filter(function (x) { return x[1] - x[0] >= 30; });
}
function sessions() { return Store.list("session"); }
function pomosOn(k) { return sessions().filter(function (s) { return s.data.day === k && s.data.mode === "focus"; }).length; }
function pomosToday() { return pomosOn(dkey()); }
function minutesOn(k) { return sessions().reduce(function (a, s) { return a + (s.data.day === k && s.data.mode === "focus" ? s.data.minutes : 0); }, 0); }
function habits() { return Store.list("habit").sort(function (a, b) { return (a.data.order || 0) - (b.data.order || 0); }); }
function streak(h) { var log = h.data.log || {}, d = new Date(), n = 0; if (!log[dkey(d)]) d = addDays(d, -1); while (log[dkey(d)]) { n++; d = addDays(d, -1); } return n; }
function studyStreak() { var d = new Date(), n = 0; if (!pomosOn(dkey(d))) d = addDays(d, -1); while (pomosOn(dkey(d))) { n++; d = addDays(d, -1); } return n; }
const Q = { tasks, taskDueMs, tasksOpen, tasksLate, tasksToday, weekStart, tasksThisWeek, classes, events, dayBlocks, nextItem, freeSlots, sessions, pomosOn, pomosToday, minutesOn, habits, streak, studyStreak };

// The board columns a task moves through.
const STATUSES = ["todo", "doing", "done"];

// Projects, notes and boards.
function projects() { return Store.list("project").sort(function (a, b) { return (a.data.order || 0) - (b.data.order || 0) || (a.data.name || "").localeCompare(b.data.name || ""); }); }

function notes() { return Store.list("note").sort(function (a, b) { return (b.data.pinned ? 1 : 0) - (a.data.pinned ? 1 : 0) || (b.updated_at || "").localeCompare(a.updated_at || ""); }); }

function boards() { return Store.list("board").sort(function (a, b) { return (b.updated_at || "").localeCompare(a.updated_at || ""); }); }

function projTasks(pid) { return tasks().filter(function (t) { return t.data.project === pid; }); }

function taskStatus(t) { return t.data.done ? "done" : t.data.status || "todo"; }

function projById(id) { var p = id ? Store.get(id) : null; return p && p.kind === "project" ? p : null; }

function folders() { return Store.list("folder").sort(function (a, b) { return (a.data.name || "").localeCompare(b.data.name || ""); }); }

function docs() { return Store.list("note").concat(Store.list("board"), Store.list("diagram"), Store.list("notebook")); }

function folderPath(fid) { var out = [], f = fid ? Store.get(fid) : null, guard = 0; while (f && f.kind === "folder" && guard++ < 20) { out.unshift(f); f = f.data.parent ? Store.get(f.data.parent) : null; } return out; }

function docTitle(x) { return x.data.title || T("untitled"); }

export { Q, STATUSES, boards, docTitle, docs, folderPath, folders, notes, projById, projTasks, projects, taskStatus };
