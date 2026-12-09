/* Habits feature: daily habits with a week grid and streaks, the study streak, and the habit form. */
import { T } from "../../core/i18n.js";
import { Q } from "../../core/queries.js";
import { Store } from "../../core/store.js";
import { U } from "../../core/util.js";
import { BIT } from "../../shared/ui/bit.js";
import { cardHead, emptyBox, foot, pageHead, subjColor } from "../../shared/ui/components.js";
import { $ } from "../../shared/ui/dom.js";
import { ICONS } from "../../shared/ui/icons.js";
import { Shell } from "../../shared/ui/shell.js";
import { UI } from "../../shared/ui/ui.js";

const addDays = U.addDays;
const celebrate = BIT.celebrate;
const closeModal = UI.closeModal;
const confirmed = UI.confirmed;
const dayName = U.dayName;
const dkey = U.dkey;
const esc = U.esc;
const habits = Q.habits;
const icon = ICONS.icon;
const minutesOn = Q.minutesOn;
const openModal = UI.openModal;
const pomosOn = Q.pomosOn;
const sessions = Q.sessions;
const streak = Q.streak;
const studyStreak = Q.studyStreak;
const tasks = Q.tasks;
const toast = UI.toast;

const views = {};

views.habitos = function () {
  var hb = habits(), days = []; for (var i = 6; i >= 0; i--) days.push(addDays(new Date(), -i));
  var maxP = 1, week = days.map(function (d) { var k = dkey(d), p = pomosOn(k); if (p > maxP) maxP = p; return { d: d, p: p, m: minutesOn(k) }; });
  var totalM = week.reduce(function (a, x) { return a + x.m; }, 0), done7 = tasks().filter(function (t) { return t.data.done && t.data.doneAt && t.data.doneAt.slice(0, 10) >= dkey(days[0]); }).length;
  var bySub = {}; sessions().forEach(function (s) { if (s.data.day >= dkey(days[0]) && s.data.mode === "focus") { var k = s.data.subject || T("no_subject"); bySub[k] = (bySub[k] || 0) + s.data.minutes; } });
  return pageHead(T("habits"), T("sub_habits"), '<button class="btn primary" data-action="new-habit">' + icon("plus") + T("new_habit") + "</button>") +
    '<div class="card" style="margin-bottom:16px"><div class="list">' + (hb.length ? hb.map(function (h) {
      var log = h.data.log || {};
      return '<div class="item habit"><div class="grow" data-action="edit-habit" data-id="' + h.id + '"><div class="t">' + esc(h.data.icon || "") + " " + esc(h.data.name) + '</div><div class="s">' + T("habit_streak", { n: streak(h) }) + '</div></div><div class="habit-days">' +
        days.map(function (d) { var k = dkey(d); return '<button class="' + (log[k] ? "on" : "") + '" data-action="habit-day" data-id="' + h.id + '" data-k="' + k + '">' + dayName(d, "narrow") + "</button>"; }).join("") + "</div></div>";
    }).join("") : emptyBox("habits", T("habits_empty"))) + "</div></div>" +
    '<div class="grid g2"><div class="card">' + cardHead(T("pomos_week")) + '<div class="bars">' + week.map(function (x) {
      return '<div class="b"><em>' + (x.p || "") + '</em><i style="height:' + Math.round(x.p / maxP * 100) + '%"></i><span>' + dayName(x.d, "short") + "</span></div>";
    }).join("") + '</div></div><div class="card">' + cardHead(T("summary")) + '<div class="stats-row" style="margin-bottom:14px">' +
    '<div class="stat"><b>' + Math.floor(totalM / 60) + "h " + (totalM % 60) + "</b><span>" + T("of_focus") + '</span></div><div class="stat"><b>' + done7 + "</b><span>" + T("tasks_done") + '</span></div><div class="stat"><b>' + studyStreak() + "</b><span>" + T("streak") + "</span></div></div>" +
    '<div class="list">' + Object.keys(bySub).sort(function (a, b) { return bySub[b] - bySub[a]; }).map(function (k) {
      return '<div class="row small" style="padding:6px 0"><i class="dot" style="background:' + subjColor(k) + '"></i><span style="flex:1">' + esc(k) + '</span><span class="muted">' + bySub[k] + " min</span></div>";
    }).join("") + "</div></div></div>";
};

function habitForm(h) {
  var d = h ? h.data : { name: "", icon: "📖" };
  openModal("<h2>" + T(h ? "edit_habit" : "new_habit_t") + "</h2>" +
    '<label class="f">' + T("habit") + '</label><input id="hName" value="' + esc(d.name) + '" placeholder="' + T("habit_ph") + '">' +
    '<label class="f">' + T("icon") + '</label><div class="swatches" id="hIcon" data-icon="' + esc(d.icon) + '">' + ["📖", "🧠", "💧", "🏃", "😴", "🧘", "✍️", "💻", "🎸", "🍎"].map(function (i) {
      return '<button type="button" class="emoji' + (i === d.icon ? " on" : "") + '" data-action="icon" data-i="' + i + '">' + i + "</button>";
    }).join("") + "</div>" + foot("del-habit", h && h.id, "", "save-habit"));
}

const actions = {
  "new-habit": function (el, id, e) {
    habitForm(null);
  },
  "edit-habit": function (el, id, e) {
    habitForm(Store.get(id));
  },
  "save-habit": function (el, id, e) {
    var hn = $("#hName").value.trim(); if (!hn) { toast(T("t_need_habit")); return; }
    var oh = id ? Store.get(id) : null;
    Store.put("habit", Object.assign({ log: {}, order: habits().length }, oh ? oh.data : {}, { name: hn, icon: $("#hIcon").getAttribute("data-icon") }), id || null);
    closeModal(); Shell.render();
  },
  "del-habit": function (el, id, e) {
    if (confirmed(el, T("t_del_habit"), T("delete"), true)) { Store.remove(id); closeModal(); Shell.render(); }
  },
  "habit-day": function (el, id, e) {
    var h = Store.get(id), log = Object.assign({}, h.data.log), k = el.getAttribute("data-k");
    if (log[k]) delete log[k]; else { log[k] = true; celebrate(); }
    Store.patch(id, { log: log }); Shell.render();
  },
};


const HabitsFeature = { views, actions };

export { HabitsFeature };
