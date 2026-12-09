/* Pomodoro timer: state, persistence and the focus/break cycle. Exports TIMER.
   app/main.js fills TIMER.hooks (render, bots, celebrate, confetti, pomosToday, unlockAudio, chime, notify). */
import { T } from "./i18n.js";
import { S, Store } from "./store.js";
import { U } from "./util.js";

var LS = window.localStorage;
var dkey = U.dkey;
var Timer = {
  st: JSON.parse(LS.getItem("es.timer") || "null") || { mode: "focus", running: false, endAt: 0, left: 0, count: 0, taskId: "" },
  save: function () { LS.setItem("es.timer", JSON.stringify(this.st)); },
  dur: function (m) { var s = S(); return (m === "focus" ? s.focus : m === "short" ? s.short : s.long) * 60000; },
  remaining: function () { return this.st.running ? this.st.endAt - Date.now() : (this.st.left || this.dur(this.st.mode)); },
  start: function () { this.hooks.unlockAudio(); this.st.endAt = Date.now() + this.remaining(); this.st.running = true; this.save(); askNotify(); this.hooks.render(); this.hooks.bots(); },
  pause: function () { this.st.left = this.remaining(); this.st.running = false; this.save(); this.hooks.render(); this.hooks.bots(); },
  reset: function () { this.st.running = false; this.st.left = 0; this.save(); this.hooks.render(); this.hooks.bots(); },
  setMode: function (m) { this.st.mode = m; this.st.running = false; this.st.left = 0; this.save(); this.hooks.render(); this.hooks.bots(); },
  skip: function () { this.finish(true); },
  finish: function (skipped) {
    var m = this.st.mode, s = S();
    if (m === "focus" && !skipped) {
      var t = this.st.taskId ? Store.get(this.st.taskId) : null;
      Store.put("session", { day: dkey(), at: new Date().toISOString(), minutes: s.focus, mode: "focus", taskId: this.st.taskId || "", subject: t ? t.data.subject || "" : "" });
      this.st.count = (this.st.count || 0) + 1;
      this.hooks.chime("break"); this.hooks.notify(T("pomo_done"), T("pomo_done_b", { n: this.hooks.pomosToday() }));
      this.hooks.celebrate(); if (this.hooks.pomosToday() === s.goal) this.hooks.confetti();
    } else if (!skipped) { this.hooks.chime("focus"); this.hooks.notify(T("break_done"), T("break_done_b")); }
    var next = m === "focus" ? (this.st.count % s.longEvery === 0 ? "long" : "short") : "focus";
    this.st.mode = next; this.st.left = 0;
    this.st.running = !!(s.autoBreak && !skipped && next !== "focus");
    if (this.st.running) this.st.endAt = Date.now() + this.dur(next);
    this.save(); this.hooks.render(); this.hooks.bots();
  },
  tick: function () { if (this.st.running && this.remaining() <= 0) this.finish(false); }
};
function askNotify() { if ("Notification" in window && Notification.permission === "default") { try { Notification.requestPermission(); } catch (e) { } } }
Timer.hooks = { render: function () { }, bots: function () { }, celebrate: function () { }, confetti: function () { }, pomosToday: function () { return 0; },
  // Sound and system notifications are UI concerns: the app plugs them in.
  unlockAudio: function () { }, chime: function () { }, notify: function () { } };
const TIMER = Timer;

export { TIMER };
