/* Home feature: today's overview (greeting, next class, due tasks, focus minutes, habits) and recent activity. */
import { T } from "../../core/i18n.js";
import { Q } from "../../core/queries.js";
import { S } from "../../core/store.js";
import { TIMER as Timer } from "../../core/timer.js";
import { U } from "../../core/util.js";
import { BIT } from "../../shared/ui/bit.js";
import { cardHead, emptyBox, foot, pageHead, taskRow } from "../../shared/ui/components.js";
import { ICONS } from "../../shared/ui/icons.js";

const addDays = U.addDays;
const botLine = BIT.botLine;
const botSVG = BIT.botSVG;
const cap = U.cap;
const currentBotState = BIT.currentBotState;
const dayBlocks = Q.dayBlocks;
const dkey = U.dkey;
const dur = U.dur;
const esc = U.esc;
const firstName = BIT.firstName;
const fmt = U.fmt;
const freeSlots = Q.freeSlots;
const fromMin = U.fromMin;
const greeting = BIT.greeting;
const habits = Q.habits;
const hm = U.hm;
const icon = ICONS.icon;
const longDate = U.longDate;
const minutesOn = Q.minutesOn;
const mmss = U.mmss;
const pomosToday = Q.pomosToday;
const quote = BIT.quote;
const sessions = Q.sessions;
const streak = Q.streak;
const studyStreak = Q.studyStreak;
const tasks = Q.tasks;
const tasksLate = Q.tasksLate;
const tasksOpen = Q.tasksOpen;
const tasksThisWeek = Q.tasksThisWeek;
const toMin = U.toMin;
const weekStart = Q.weekStart;

const views = {};

views.inicio = function () {
  var now = new Date(), s = S(), p = pomosToday(), hb = habits(), wk = tasksThisWeek(), late = tasksLate().length;
  var weekMin = 0; for (var i = 0; i < 7; i++) weekMin += minutesOn(dkey(addDays(weekStart(dkey()), i)));
  var name = firstName();
  var head = pageHead(esc(greeting() + (name ? ", " + name : "")),
    esc(cap(longDate(now))) + (s.quotes ? '<span class="quote"> · “' + esc(quote()) + "”</span>" : ""),
    '<button class="btn primary" data-action="new-task">' + icon("plus") + T("tile_task") + "</button>");
  // Hero: a gauge with the day's progress, four stat tiles and a card to ask Bit.
  var kd = dkey(), dueToday = tasks().filter(function (t) { return t.data.due === kd; }), doneToday = dueToday.filter(function (t) { return t.data.done; }).length;
  var hDone = hb.filter(function (h) { return (h.data.log || {})[kd]; }).length, parts = [Math.min(1, p / Math.max(1, s.goal))];
  if (dueToday.length) parts.push(doneToday / dueToday.length);
  if (hb.length) parts.push(hDone / hb.length);
  var score = Math.round(parts.reduce(function (x, y) { return x + y; }, 0) / parts.length * 100);
  var mood = score >= 80 ? "hero_great" : score >= 45 ? "hero_good" : score > 0 ? "hero_going" : "hero_start";
  var R = 80, L = Math.PI * R, off = L * (1 - score / 100);
  var gauge = '<svg class="gauge" viewBox="0 0 200 112" aria-hidden="true"><path d="M20 100 A80 80 0 0 1 180 100" class="g-track"/><path d="M20 100 A80 80 0 0 1 180 100" class="g-val" style="stroke-dasharray:' + L.toFixed(1) + ";stroke-dashoffset:" + off.toFixed(1) + '"/></svg>';
  function tile(href, ic, label, val, foot, warn) { return '<a class="tile" href="' + href + '"><span class="tile-top"><span class="tile-ic">' + icon(ic) + '</span><span class="tile-go">' + icon("arrowur") + '</span></span><b>' + val + '</b><span class="tile-l">' + label + '</span>' + (foot ? '<span class="tile-f' + (warn ? " warn" : "") + '">' + foot + "</span>" : "") + "</a>"; }
  var kpis = '<div class="hero">' +
    '<a class="hero-main" href="#foco"><div class="hm-top"><span>' + T("hero_today") + '</span><span class="chip">' + esc(cap(fmt(now, { weekday: "long" }))) + "</span></div>" +
    '<div class="hm-gauge">' + gauge + '<div class="hm-val"><small>' + T(mood) + "</small><b>" + score + "<i>%</i></b></div></div>" +
    '<div class="hm-legend"><span><i style="background:var(--accent)"></i>' + T("hero_pomos", { a: p, b: s.goal }) + "</span>" + (dueToday.length ? "<span><i style=\"background:#2e90fa\"></i>" + T("hero_tasks", { a: doneToday, b: dueToday.length }) + "</span>" : "") + (hb.length ? '<span><i style="background:#17b26a"></i>' + T("hero_habits", { a: hDone, b: hb.length }) + "</span>" : "") + "</div></a>" +
    '<div class="tiles">' +
    tile("#foco", "target", T("kpi_focus"), p + "<small>/" + s.goal + "</small>", "") +
    tile("#foco", "clock", T("kpi_min"), minutesOn(dkey()), T("week_total", { t: dur(weekMin) })) +
    tile("#habitos", "habits", T("kpi_streak"), studyStreak(), T("streak_d")) +
    tile("#tareas", "flag", T("kpi_week"), wk.length, late ? T("overdue_x", { n: late }) : T("all_clear"), late) + "</div>" +
    '<div class="mentor"><span class="mentor-bot">' + botSVG(currentBotState()) + '</span><div class="mentor-t"><b>' + T("hero_ask") + "</b><span>" + T("hero_ask_d") + '</span></div><button class="btn mentor-btn" data-action="bit">' + T("hero_ask_btn") + "</button></div>" +
    "</div>";
  var k = dkey(), nowMin = now.getHours() * 60 + now.getMinutes(), rows = [];
  dayBlocks(k).forEach(function (b) { rows.push({ s: b.s, html: '<div class="sched-row' + (b.e <= nowMin ? " past" : b.s <= nowMin ? " now" : "") + '" data-action="' + (b.kind === "class" ? "edit-class" : "edit-event") + '" data-id="' + b.id + '" style="--c:' + b.color + '"><span class="tm">' + fromMin(b.s) + " – " + fromMin(b.e) + '</span><span class="ln"></span><div class="bd"><b>' + esc(b.title) + "</b>" + (b.sub ? "<span>" + esc(b.sub) + "</span>" : "") + "</div></div>" }); });
  freeSlots(k).forEach(function (f) { rows.push({ s: f[0], html: '<div class="sched-row free" data-action="new-event" data-k="' + k + '" data-s="' + fromMin(f[0]) + '" data-e="' + fromMin(Math.min(f[0] + 60, f[1])) + '"><span class="tm">' + fromMin(f[0]) + " – " + fromMin(f[1]) + '</span><span class="ln"></span><div class="bd"><b>' + T("free_time") + " · " + dur(f[1] - f[0]) + "</b></div></div>" }); });
  tasksOpen().forEach(function (t) { if (t.data.due === k) rows.push({ s: toMin(t.data.time || "23:59"), html: '<div class="sched-row" data-action="edit-task" data-id="' + t.id + '" style="--c:var(--bad)"><span class="tm">' + (t.data.time || "23:59") + '</span><span class="ln"></span><div class="bd"><b>' + esc(t.data.title) + "</b><span>" + T("due_label") + (t.data.subject ? " · " + esc(t.data.subject) : "") + "</span></div></div>" }); });
  rows.sort(function (a, b) { return a.s - b.s; });
  var sched = '<div class="card">' + cardHead(T("schedule_today"), '<a class="btn ghost small" href="#calendario">' + T("calendar") + icon("right") + "</a>") +
    (rows.length ? '<div class="sched">' + rows.map(function (r) { return r.html; }).join("") + "</div>" : emptyBox("calendar", T("sched_empty"))) + "</div>";
  var open = tasksOpen().slice(0, 6);
  var upcoming = '<div class="card">' + cardHead(T("upcoming"), '<a class="btn ghost small" href="#tareas">' + T("see_all") + icon("right") + "</a>") +
    (open.length ? '<div class="list">' + open.map(taskRow).join("") + "</div>" : emptyBox("inbox", T("nothing_pending"))) + "</div>";
  var st = Timer.st;
  var focus = '<div class="card">' + cardHead(T("tile_pomo"), '<a class="btn ghost small" href="#foco">' + T("open_focus") + icon("right") + "</a>") +
    '<div class="focus-mini"><div style="flex:1"><div class="t" id="homeTimer">' + mmss(Timer.remaining()) + '</div><div class="m">' + T(st.mode === "focus" ? "focus" : st.mode === "short" ? "short_break" : "long_break") + "</div></div>" +
    (st.running ? '<button class="btn" data-action="pause">' + icon("pause") + T("pause") + "</button>" : '<button class="btn primary" data-action="start">' + icon("play") + T("start") + "</button>") + "</div></div>";
  var bit = '<div class="card">' + cardHead(T("assistant"), '<button class="btn ghost small" data-action="bit">' + icon("sparkle") + T("bit_talk") + "</button>") + '<div class="assistant" data-action="bit" style="cursor:pointer">' + botSVG(currentBotState()) + '<div class="msg">' + botLine() + "</div></div></div>";
  var hdone = hb.filter(function (h) { return (h.data.log || {})[k]; }).length;
  var hab = '<div class="card">' + cardHead(T("habits_today"), '<span class="chip">' + hdone + "/" + hb.length + "</span>") +
    (hb.length ? hb.map(function (h) {
      var on = (h.data.log || {})[k];
      return '<div class="hab-row"><button class="check ' + (on ? "on" : "") + '" data-action="habit-day" data-id="' + h.id + '" data-k="' + k + '">' + icon("check") + '</button><span class="nm">' + esc(h.data.icon || "") + " " + esc(h.data.name) + '</span><span class="small muted">' + streak(h) + "d</span></div>";
    }).join("") : emptyBox("habits", T("habits_empty"), ["#habitos", T("new_habit")])) + "</div>";
  return head + kpis + '<div class="dash"><div class="stack">' + sched + upcoming + '</div><div class="stack">' + focus + hab + activity() + "</div></div>";
};

function activity() {
  var k = dkey(), ev = [];
  sessions().forEach(function (x) { if (x.data.day === k && x.data.mode === "focus") ev.push({ at: x.data.at, ic: "focus", msg: T("act_pomo", { s: x.data.subject || T("general") }) + " · " + x.data.minutes + " min" }); });
  tasks().forEach(function (t) { if (t.data.done && (t.data.doneAt || "").slice(0, 10) === k) ev.push({ at: t.data.doneAt, ic: "check", msg: T("act_done", { t: t.data.title }) }); });
  habits().forEach(function (h) { if ((h.data.log || {})[k]) ev.push({ at: h.updated_at, ic: "habits", msg: T("act_habit", { t: h.data.name }) }); });
  ev.sort(function (a, b) { return (b.at || "").localeCompare(a.at || ""); });
  return '<div class="card">' + cardHead(T("activity")) + (ev.length ? ev.slice(0, 8).map(function (e) {
    var d = new Date(e.at); return '<div class="act"><span class="tm">' + (isNaN(d) ? "" : hm(d)) + "</span>" + icon(e.ic) + "<span>" + esc(e.msg) + "</span></div>";
  }).join("") : '<div class="small muted">' + T("act_empty") + "</div>") + "</div>";
}

const HomeFeature = { views };

export { HomeFeature };
