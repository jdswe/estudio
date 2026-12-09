/* Clock mode (the full-screen desk clock): wake lock, scene, timer and quote.
   Exports CLOCK. app.js fills CLOCK.hooks with the data it needs. */
import { T } from "../../core/i18n.js";
import { Scene } from "../../shared/ui/scene.js";
import { S } from "../../core/store.js";
import { TIMER as Timer } from "../../core/timer.js";
import { U } from "../../core/util.js";

var q = function (sel, root) { return (root || document).querySelector(sel); };

var hm = U.hm, longDate = U.longDate, mmss = U.mmss, dur = U.dur, relDay = U.relDay;
var hooks = {
  musicPlaying: function () { return false; },
  botSVG: function () { return ""; }, currentBotState: function () { return ""; },
  nextItem: function () { return null; }, tasksOpen: function () { return []; }, quote: function () { return ""; },
};
var wakeLock = null, aodOn = false, lastQuote = "";
function aodEnter() {
  aodOn = true; q("#aod").classList.remove("hidden"); q("#aodBot").innerHTML = hooks.botSVG(hooks.currentBotState());
  if (!q("#aodFuji").innerHTML) q("#aodFuji").innerHTML = Scene.fujiOutline();
  var scenic = S().aodStyle !== "negro";
  q("#aod").classList.toggle("scenic", scenic);
  if (scenic) {
    var pet = ""; if (S().petals) for (var i = 0; i < 7; i++) pet += '<i class="petal" style="left:' + (Math.random() * 100).toFixed(0) + '%;width:10px;height:7px;animation-duration:' + (14 + Math.random() * 10).toFixed(1) + "s," + (3 + Math.random() * 3).toFixed(1) + "s;animation-delay:-" + (Math.random() * 20).toFixed(1) + 's,0s"></i>';
    q("#aodScene").innerHTML = '<div class="aod-art">' + Scene.art(S().scene) + '</div><div class="aod-branch">' + Scene.branch() + "</div>" + pet + '<div class="aod-shade"></div>';
  } else q("#aodScene").innerHTML = "";
  lastQuote = ""; q("#aodHint").textContent = T("tap_exit");
  try { var el = document.documentElement; if (el.requestFullscreen) el.requestFullscreen().catch(function () { }); } catch (e) { }
  requestWake(); aodTick(); aodShift();
}
function aodExit() {
  aodOn = false; q("#aod").classList.add("hidden");
  try { if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen(); } catch (e) { }
  if (wakeLock) { wakeLock.release().catch(function () { }); wakeLock = null; }
}
function requestWake() { if ("wakeLock" in navigator) navigator.wakeLock.request("screen").then(function (w) { wakeLock = w; }).catch(function () { }); }
function aodShift() {
  var i = q("#aodInner"); i.style.left = (50 + (Math.random() * 10 - 5)) + "%"; i.style.top = (48 + (Math.random() * 8 - 4)) + "%";
  var h = new Date().getHours(); q("#aod").classList.toggle("dim", h >= 22 || h < 6);
}
function aodTick() {
  var now = new Date(), hh = now.getHours(), st = Timer.st;
  q("#aodTime").textContent = hm(now); q("#aodDate").textContent = longDate(now);
  q("#aodKicker").textContent = T(hh >= 5 && hh < 12 ? "morning" : hh < 18 ? "afternoon" : "night") + " · Estudio" + (hooks.musicPlaying() ? "  ·  ♪ lofi" : "");
  q("#aodTimer").textContent = st.running || st.left ? (st.mode === "focus" ? T("aod_focus") + " " : T("aod_break") + " ") + mmss(Timer.remaining()) + (st.running ? "" : " " + T("aod_paused")) : "";
  var nx = hooks.nextItem(), t = hooks.tasksOpen()[0], parts = [];
  if (nx && nx.inMin < 1440) parts.push(nx.now ? T("now_label") + ": " + nx.title : nx.title + " · " + T("in_time", { t: dur(nx.inMin) }));
  if (t) parts.push(T("aod_due", { t: t.data.title + (t.data.due ? " · " + relDay(t.data.due) : "") }));
  q("#aodNext").textContent = parts.join("   •   ");
  var q = S().quotes ? hooks.quote() : "", qe = q("#aodQuote");
  if (q !== lastQuote) { lastQuote = q; qe.classList.remove("show"); setTimeout(function () { qe.textContent = q ? "“" + q + "”" : ""; qe.classList.add("show"); }, 600); }
}

const CLOCK = {
  aodEnter: aodEnter, aodExit: aodExit, aodTick: aodTick, aodShift: aodShift, requestWake: requestWake,
  on: function () { return aodOn; }, hooks: hooks,
};

export { CLOCK };
