/* Calendar feature: the week/3-day/day grid with classes, study blocks, free slots and focus sessions,
   the class and event forms, navigation and the .ics export. */
import { T } from "../../core/i18n.js";
import { ICS } from "../../core/ics.js";
import { Q, notes } from "../../core/queries.js";
import { S, Store } from "../../core/store.js";
import { U } from "../../core/util.js";
import { cardHead, foot, pageHead, rangeLabel, subjColor, swatches, tip } from "../../shared/ui/components.js";
import { $, LS } from "../../shared/ui/dom.js";
import { ICONS } from "../../shared/ui/icons.js";
import { Shell } from "../../shared/ui/shell.js";
import { UI } from "../../shared/ui/ui.js";

const COLORS = U.COLORS;
const addDays = U.addDays;
const cap = U.cap;
const classes = Q.classes;
const closeModal = UI.closeModal;
const confirmed = UI.confirmed;
const dayBlocks = Q.dayBlocks;
const dayName = U.dayName;
const dkey = U.dkey;
const dur = U.dur;
const esc = U.esc;
const events = Q.events;
const exportICS = ICS.exportICS;
const freeSlots = Q.freeSlots;
const fromMin = U.fromMin;
const icon = ICONS.icon;
const openModal = UI.openModal;
const pad = U.pad;
const parseDay = U.parseDay;
const relDay = U.relDay;
const sessions = Q.sessions;
const tasksOpen = Q.tasksOpen;
const toMin = U.toMin;
const toast = UI.toast;
const weekStart = Q.weekStart;

const views = {};

var calRender = { top: 0 };

var calView = LS.getItem("es.calView") || (window.innerWidth < 700 ? "3" : "7"), calAnchor = dkey(), calScrolled = false;

// ---------- calendario ----------
var HOUR = 56;

// After the calendar renders: scroll to the current hour once, then keep the user's scroll.
function calMounted(r, changed) {
  if (changed) calScrolled = false;
  if (r !== "calendario") return;
  var sc = $("#calScroll"); if (!sc) return;
  if (!calScrolled) { sc.scrollTop = Math.max(0, (new Date().getHours() - S().dayFrom - 1) * HOUR); calScrolled = true; } else sc.scrollTop = calRender.top || 0;
  sc.addEventListener("scroll", function () { calRender.top = sc.scrollTop; });
}

// Every tick: move the "now" line.
function calTick(r, now) {
  if (r !== "calendario") return;
  var cn = $("#calNow"); if (cn) cn.style.top = ((now.getHours() * 60 + now.getMinutes() - S().dayFrom * 60) / 60 * HOUR) + "px";
}

function calStep(dir) { var step = (calView === "7" ? 7 : +calView) * dir; calAnchor = dkey(addDays(parseDay(calAnchor), step)); Shell.render(); }

function calDays() {
  var n = calView === "1" ? 1 : calView === "3" ? 3 : 7, start = calView === "7" ? weekStart(calAnchor) : parseDay(calAnchor), out = [];
  for (var i = 0; i < n; i++) out.push(addDays(start, i));
  return out;
}

function lanes(blocks) { // reparte bloques que se solapan en carriles
  var groups = [], cur = null;
  blocks.forEach(function (b) {
    if (!cur || b.s >= cur.end) { cur = { items: [], end: b.e }; groups.push(cur); }
    cur.items.push(b); cur.end = Math.max(cur.end, b.e);
  });
  groups.forEach(function (g) {
    var laneEnds = [];
    g.items.forEach(function (b) { var l = 0; while (laneEnds[l] > b.s) l++; laneEnds[l] = b.e; b.lane = l; });
    g.items.forEach(function (b) { b.lanes = laneEnds.length; });
  });
  return blocks;
}

views.calendario = function () {
  var s = S(), H0 = Math.min(s.dayFrom, 23), H1 = Math.max(s.dayTo, H0 + 1), days = calDays(), today = dkey(), nowD = new Date(), nowMin = nowD.getHours() * 60 + nowD.getMinutes();
  var hours = ""; for (var h = H0; h < H1; h++) hours += '<div class="cal-hour" style="height:' + HOUR + 'px"><span>' + pad(h) + ":00</span></div>";
  var head = days.map(function (d) {
    var k = dkey(d); return '<div class="cal-dh' + (k === today ? " today" : "") + '" data-action="cal-day" data-k="' + k + '"><span>' + dayName(d, "short") + "</span><b>" + d.getDate() + "</b></div>";
  }).join("");
  var cols = days.map(function (d) {
    var k = dkey(d), blocks = lanes(dayBlocks(k)), html = "";
    freeSlots(k).forEach(function (f) { var a = Math.max(f[0], H0 * 60), b = Math.min(f[1], H1 * 60); if (b > a) html += '<div class="cal-free" style="top:' + ((a - H0 * 60) / 60 * HOUR) + "px;height:" + ((b - a) / 60 * HOUR) + 'px"></div>'; });
    blocks.forEach(function (b) {
      var a = Math.max(b.s, H0 * 60), e = Math.min(b.e, H1 * 60); if (e <= a) return;
      var w = 100 / b.lanes, top = (a - H0 * 60) / 60 * HOUR, hgt = Math.max(20, (e - a) / 60 * HOUR - 2);
      html += '<div class="cal-ev ' + b.kind + (b.type ? " t-" + b.type : "") + '" data-action="' + (b.kind === "class" ? "edit-class" : "edit-event") + '" data-id="' + b.id + '" style="top:' + top + "px;height:" + hgt + "px;left:calc(" + (b.lane * w) + "% + 2px);width:calc(" + w + "% - 4px);--c:" + b.color + '">' +
        "<b>" + (b.kind === "event" ? icon(b.type === "meeting" ? "users" : "pin", "mini") : "") + esc(b.title) + "</b><span>" + fromMin(b.s) + "–" + fromMin(b.e) + (b.sub ? " · " + esc(b.sub) : "") + "</span></div>";
    });
    sessions().forEach(function (x) {
      if (x.data.day !== k || x.data.mode !== "focus") return; var end = new Date(x.data.at), e = end.getHours() * 60 + end.getMinutes(), a = e - x.data.minutes;
      if (e > H0 * 60 && a < H1 * 60) html += '<div class="cal-focus" title="' + T("focus_done") + '" style="top:' + ((Math.max(a, H0 * 60) - H0 * 60) / 60 * HOUR) + "px;height:" + ((Math.min(e, H1 * 60) - Math.max(a, H0 * 60)) / 60 * HOUR) + 'px"></div>';
    });
    var dueAt = {}, dueOrder = [];
    tasksOpen().forEach(function (t) { if (t.data.due !== k) return; var tm = t.data.time || "23:59"; if (!dueAt[tm]) { dueAt[tm] = []; dueOrder.push(tm); } dueAt[tm].push(t); });
    dueOrder.sort().forEach(function (tm) {
      var list = dueAt[tm], t = list[0], m = toMin(tm); if (m < H0 * 60 || m > H1 * 60) m = Math.min(Math.max(m, H0 * 60), H1 * 60 - 20);
      var top = (m - H0 * 60) / 60 * HOUR - 11;
      html += list.length === 1
        ? '<div class="cal-due" data-action="edit-task" data-id="' + t.id + '" style="top:' + top + "px;--c:" + subjColor(t.data.subject) + '">' + icon("flag", "mini") + esc(t.data.title) + "</div>"
        : '<a class="cal-due many" href="#tareas" title="' + esc(list.map(function (x) { return x.data.title; }).join("\n")) + '" style="top:' + top + 'px">' + icon("flag", "mini") + T("n_due", { n: list.length }) + " · " + tm + "</a>";
    });
    if (k === today && nowMin >= H0 * 60 && nowMin <= H1 * 60) html += '<div class="cal-now" id="calNow" style="top:' + ((nowMin - H0 * 60) / 60 * HOUR) + 'px"></div>';
    return '<div class="cal-col' + (k === today ? " today" : "") + '" data-action="cal-slot" data-k="' + k + '" style="height:' + ((H1 - H0) * HOUR) + 'px">' + html + "</div>";
  }).join("");
  var free = days.map(function (d) {
    var k = dkey(d), fs = freeSlots(k); if (!fs.length) return "";
    return '<div class="free-day"><span class="day-label">' + esc(relDay(k)) + "</span>" + fs.map(function (f) {
      return '<button class="chip free" data-action="new-event" data-k="' + k + '" data-s="' + fromMin(f[0]) + '" data-e="' + fromMin(Math.min(f[0] + 60, f[1])) + '">' + fromMin(f[0]) + "–" + fromMin(f[1]) + " · " + dur(f[1] - f[0]) + "</button>";
    }).join("") + "</div>";
  }).join("");
  var freeToday = freeSlots(today).reduce(function (a, x) { return a + x[1] - x[0]; }, 0);
  return pageHead(T("calendar"), T("sub_cal") + ' <span class="chip on-ok" style="margin-left:6px">' + T("free_today") + " · " + dur(freeToday) + "</span>",
    '<button class="btn ghost" data-action="ics">' + icon("download") + T("export_cal") + '</button><button class="btn" data-action="new-class">' + icon("plus") + T("new_class") + '</button><button class="btn primary" data-action="new-event">' + icon("pin") + T("new_block") + "</button>") +
    '<div class="cal-bar"><div class="row"><button class="btn small icon-only" data-action="cal-prev" aria-label="prev">' + icon("left") + '</button><button class="btn small" data-action="cal-today">' + T("today") + '</button><button class="btn small icon-only" data-action="cal-next" aria-label="next">' + icon("right") + "</button>" +
    '<span class="cal-range">' + rangeLabel(days[0], days[days.length - 1]) + "</span></div>" +
    '<div class="seg">' + [["1", "day"], ["3", "three_days"], ["7", "week"]].map(function (v) { return '<button class="' + (calView === v[0] ? "on" : "") + '" data-action="cal-view" data-v="' + v[0] + '">' + T(v[1]) + "</button>"; }).join("") + "</div></div>" +
    '<div class="card pad0" style="--n:' + days.length + '"><div class="cal-head"><div class="cal-gut"></div>' + head + '</div><div class="cal-scroll" id="calScroll"><div class="cal-body"><div class="cal-gut">' + hours + "</div>" + cols + "</div></div></div>" +
    tip("calendar", T("cal_hint"), "cal") +
    '<div class="card">' + cardHead(T("free_slots")) + (free || '<div class="small muted">' + T("no_free") + "</div>") + "</div>";
};

function classForm(c) {
  var d = c ? c.data : { name: "", day: new Date().getDay() || 1, start: "08:00", end: "10:00", room: "", teacher: "", color: COLORS[classes().length % COLORS.length] };
  var wk = [1, 2, 3, 4, 5, 6, 0].map(function (i) { var x = addDays(new Date(2024, 0, 7), i); return '<option value="' + i + '"' + (d.day === i ? " selected" : "") + ">" + cap(dayName(x)) + "</option>"; }).join("");
  openModal("<h2>" + T(c ? "edit_class" : "new_class_t") + "</h2>" +
    '<label class="f">' + T("subject") + '</label><input id="cName" value="' + esc(d.name) + '" placeholder="' + T("class_ph") + '">' +
    '<label class="f">' + T("weekday") + '</label><select id="cDay">' + wk + "</select>" +
    '<div class="grid g2" style="gap:12px"><div><label class="f">' + T("start_t") + '</label><input id="cStart" type="time" value="' + d.start + '"></div><div><label class="f">' + T("end_t") + '</label><input id="cEnd" type="time" value="' + d.end + '"></div></div>' +
    '<div class="grid g2" style="gap:12px"><div><label class="f">' + T("room") + '</label><input id="cRoom" value="' + esc(d.room || "") + '"></div><div><label class="f">' + T("teacher") + '</label><input id="cTeacher" value="' + esc(d.teacher || "") + '"></div></div>' +
    '<label class="f">' + T("color") + "</label>" + swatches("cColor", d.color) + foot("del-class", c && c.id, "", "save-class"));
}

function eventForm(ev, pre) {
  var d = ev ? ev.data : Object.assign({ title: "", type: "study", date: dkey(), start: "14:00", end: "15:00", color: COLORS[0], notes: "" }, pre || {});
  openModal("<h2>" + T(ev ? "edit_block" : "new_block_t") + "</h2>" +
    '<label class="f">' + T("block_title") + '</label><input id="eTitle" value="' + esc(d.title) + '" placeholder="' + T("block_ph") + '">' +
    '<label class="f">' + T("type") + '</label><div class="seg" id="eType">' + [["study", "study_block"], ["meeting", "meeting"], ["busy", "busy"], ["personal", "personal"]].map(function (x) {
      return '<button type="button" class="' + (d.type === x[0] ? "on" : "") + '" data-action="prio" data-p="' + x[0] + '">' + T(x[1]) + "</button>";
    }).join("") + "</div>" +
    '<div class="g3c"><div><label class="f">' + T("date") + '</label><input id="eDate" type="date" value="' + d.date + '"></div><div><label class="f">' + T("start_t") + '</label><input id="eStart" type="time" value="' + d.start + '"></div><div><label class="f">' + T("end_t") + '</label><input id="eEnd" type="time" value="' + d.end + '"></div></div>' +
    '<label class="f">' + T("color") + "</label>" + swatches("eColor", d.color) +
    '<label class="f">' + T("meet_link") + '</label><input id="eLink" type="url" inputmode="url" placeholder="https://meet.google.com/…" value="' + esc(d.link || "") + '">' +
    '<label class="f">' + T("notes") + '</label><textarea id="eNotes" rows="2">' + esc(d.notes || "") + "</textarea>" + foot("del-event", ev && ev.id, d.link ? '<a class="btn ghost" target="_blank" rel="noopener" href="' + esc(d.link) + '">' + icon("link") + T("join") + "</a>" : "", "save-event"));
}

const actions = {
  "new-class": function (el, id, e) {
    classForm(null);
  },
  "edit-class": function (el, id, e) {
    e.stopPropagation(); classForm(Store.get(id));
  },
  "save-class": function (el, id, e) {
    var nm = $("#cName").value.trim(); if (!nm) { toast(T("t_need_subject")); return; }
    if (toMin($("#cEnd").value) <= toMin($("#cStart").value)) { toast(T("t_end_after")); return; }
    Store.put("class", { name: nm, day: +$("#cDay").value, start: $("#cStart").value, end: $("#cEnd").value, room: $("#cRoom").value.trim(), teacher: $("#cTeacher").value.trim(), color: $("#cColor").getAttribute("data-color") }, id || null);
    closeModal(); Shell.render(); toast(T("t_class_saved"));
  },
  "del-class": function (el, id, e) {
    if (confirmed(el, T("t_del_class"), T("delete"), true)) { Store.remove(id); closeModal(); Shell.render(); }
  },
  "new-event": function (el, id, e) {
    var k0 = el.getAttribute("data-k");
    eventForm(null, k0 ? { date: k0, start: el.getAttribute("data-s"), end: el.getAttribute("data-e") } : { date: calAnchor > dkey() ? calAnchor : dkey() });
  },
  "edit-event": function (el, id, e) {
    e.stopPropagation(); eventForm(Store.get(id));
  },
  "save-event": function (el, id, e) {
    var et = $("#eTitle").value.trim(); if (!et) { toast(T("t_need_block")); return; }
    if (toMin($("#eEnd").value) <= toMin($("#eStart").value)) { toast(T("t_end_after")); return; }
    var ty = $("#eType .on");
    Store.put("event", { title: et, type: ty ? ty.getAttribute("data-p") : "study", date: $("#eDate").value, start: $("#eStart").value, end: $("#eEnd").value, color: $("#eColor").getAttribute("data-color"), notes: $("#eNotes").value, link: ($("#eLink").value || "").trim() }, id || null);
    closeModal(); Shell.render(); toast(T("t_block_saved"));
  },
  "del-event": function (el, id, e) {
    if (confirmed(el, T("t_del_block"), T("delete"), true)) { Store.remove(id); closeModal(); Shell.render(); }
  },
  "cal-slot": function (el, id, e) {
    if (e.target !== el && !e.target.classList.contains("cal-free")) return;
    var r = el.getBoundingClientRect(), m = S().dayFrom * 60 + (e.clientY - r.top) / HOUR * 60, st0 = Math.floor(m / 30) * 30;
    eventForm(null, { date: el.getAttribute("data-k"), start: fromMin(st0), end: fromMin(Math.min(st0 + 60, 1439)) });
  },
  "cal-day": function (el, id, e) {
    calAnchor = el.getAttribute("data-k"); calView = "1"; LS.setItem("es.calView", calView); Shell.render();
  },
  "cal-view": function (el, id, e) {
    calView = el.getAttribute("data-v"); LS.setItem("es.calView", calView); Shell.render();
  },
  "cal-today": function (el, id, e) {
    calAnchor = dkey(); calScrolled = false; Shell.render();
  },
  "cal-prev": function (el, id, e) {
    calStep(-1);
  },
  "cal-next": function (el, id, e) {
    calStep(1);
  },
  "ics": function (el, id, e) {
    if (!classes().length && !events().length && !tasksOpen().length) toast(T("t_add_classes")); else exportICS();
  },
};


Shell.provide("calendar.eventForm", eventForm);

const CalendarFeature = { views, actions, mounted: calMounted, tick: calTick };

export { CalendarFeature };
