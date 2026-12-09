/* Focus feature: the pomodoro view (ring, modes, linked task, today's stats) and its timer actions.
   The music player inside it comes from the music feature through Shell commands. */
import { T } from "../../core/i18n.js";
import { Q } from "../../core/queries.js";
import { S } from "../../core/store.js";
import { TIMER as Timer } from "../../core/timer.js";
import { U } from "../../core/util.js";
import { cardHead, pageHead } from "../../shared/ui/components.js";
import { $ } from "../../shared/ui/dom.js";
import { ICONS } from "../../shared/ui/icons.js";
import { Shell } from "../../shared/ui/shell.js";

const dkey = U.dkey;
const esc = U.esc;
const icon = ICONS.icon;
const minutesOn = Q.minutesOn;
const mmss = U.mmss;
const pomosToday = Q.pomosToday;
const tasksOpen = Q.tasksOpen;

const views = {};

views.foco = function () {
  var st = Timer.st, total = Timer.dur(st.mode), left = Timer.remaining(), frac = Math.max(0, Math.min(1, left / total));
  var C = 2 * Math.PI * 140, s = S();
  var dots = ""; for (var i = 0; i < s.longEvery; i++) dots += "<i class='" + (i < (st.count % s.longEvery) ? "on" : "") + "'></i>";
  var label = st.mode === "focus" ? T("focus") : st.mode === "short" ? T("short_break") : T("long_break");
  var opts = tasksOpen().map(function (x) { return '<option value="' + x.id + '"' + (x.id === st.taskId ? " selected" : "") + ">" + esc(x.data.title) + (x.data.subject ? " · " + esc(x.data.subject) : "") + "</option>"; }).join("");
  var timer = '<div class="card pomo"><div class="seg">' + ["focus", "short", "long"].map(function (m) {
    return '<button class="' + (st.mode === m ? "on" : "") + '" data-action="mode" data-m="' + m + '">' + T(m === "focus" ? "m_focus" : m === "short" ? "m_short" : "m_long", { n: m === "focus" ? s.focus : m === "short" ? s.short : s.long }) + "</button>";
  }).join("") + "</div>" +
    '<div class="ring ' + (st.mode !== "focus" ? "brk" : "") + '"><svg viewBox="0 0 300 300"><defs>' +
    '<linearGradient id="g1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color:var(--accent)"/><stop offset="1" style="stop-color:var(--accent-2)"/></linearGradient>' +
    '<linearGradient id="g2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#22c55e"/><stop offset="1" stop-color="#38bdf8"/></linearGradient></defs>' +
    '<circle class="track" cx="150" cy="150" r="140" fill="none" stroke-width="8"/>' +
    '<circle class="prog" id="ringProg" cx="150" cy="150" r="140" fill="none" stroke-width="8" stroke-dasharray="' + C + '" stroke-dashoffset="' + (C * (1 - frac)) + '"/></svg>' +
    '<div class="ring-center"><div class="ring-time" id="ringTime">' + mmss(left) + '</div><div class="ring-label">' + label + '</div><div class="dots">' + dots + "</div></div></div>" +
    '<div class="ctrls"><button class="btn icon-only lg" data-action="reset" title="Reset">' + icon("reset") + "</button>" +
    (st.running ? '<button class="btn lg" data-action="pause">' + icon("pause") + T("pause") + "</button>" : '<button class="btn primary lg" data-action="start">' + icon("play") + (left < total ? T("resume") : T("start")) + "</button>") +
    '<button class="btn icon-only lg" data-action="skip" title="Skip">' + icon("skip") + "</button></div></div>";
  var side = '<div class="stack"><div class="card">' + cardHead(T("working_on")) + '<select data-action="pick-task"><option value="">' + T("no_task") + "</option>" + opts + "</select>" +
    '<div class="row" style="margin-top:14px"><span class="small muted">' + T("today_stats", { p: pomosToday(), m: minutesOn(dkey()) }) + "</span></div></div>" +
    '<div class="card">' + cardHead(T("music"), '<button class="btn ghost small" data-action="music-panel">' + T("all_music") + icon("right") + "</button>") +
    '<div id="focusPlayer">' + Shell.command("music.player", false) + "</div>" +
    '<button id="btnRain" class="btn ghost small' + (Shell.command("music.rainOn") ? " on" : "") + '" data-action="rain" style="margin-top:12px">' + icon("rain") + T("rain") + "</button></div>" +
    "</div>";
  return pageHead(T("focus"), T("sub_focus")) + '<div class="focus-grid">' + timer + side + "</div>";
};

const actions = {
  "start": function (el, id, e) {
    Timer.start();
  },
  "pause": function (el, id, e) {
    Timer.pause();
  },
  "reset": function (el, id, e) {
    Timer.reset();
  },
  "skip": function (el, id, e) {
    Timer.skip();
  },
  "mode": function (el, id, e) {
    Timer.setMode(el.getAttribute("data-m"));
  },
};

// Every tick: the ring and the time left.
function focusTick(r) {
  if (r !== "foco") return;
  var rt = $("#ringTime"), rp = $("#ringProg");
  if (rt) rt.textContent = mmss(Timer.remaining());
  if (rp) { var C = 2 * Math.PI * 140; rp.setAttribute("stroke-dashoffset", C * (1 - Math.max(0, Math.min(1, Timer.remaining() / Timer.dur(Timer.st.mode))))); }
}

// The task the pomodoro is linked to.
document.addEventListener("change", function (e) { if (e.target.getAttribute("data-action") === "pick-task") { Timer.st.taskId = e.target.value; Timer.save(); Shell.render(); } });

const FocusFeature = { views, actions, tick: focusTick };

export { FocusFeature };
