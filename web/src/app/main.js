/* Estudio v5 — app de estudio. Sin dependencias; compatible con Safari de iOS 15.
   Textos en i18n.js (inglés por defecto, español, portugués). */
import { BIT } from "../shared/ui/bit.js";
import { CLOCK } from "../features/focus/clock.js";
import { I18N, T } from "../core/i18n.js";
import { ICONS } from "../shared/ui/icons.js";
import { ICS } from "../core/ics.js";
import { Lofi } from "../features/music/lofi.js";
import { MD } from "../shared/ui/md.js";
import { MUSIC } from "../features/music/music.js";
import { Q } from "../core/queries.js";
import { SOUND } from "../shared/ui/sound.js";
import { SPOTIFY } from "../features/music/spotify.js";
import { S, Store, setS } from "../core/store.js";
import { Sync } from "../core/sync.js";
import { THEME } from "../shared/ui/theme.js";
import { TIMER as Timer } from "../core/timer.js";
import { UI } from "../shared/ui/ui.js";
import { U } from "../core/util.js";
import { $, $$, LS, download } from "../shared/ui/dom.js";
import { Shell } from "../shared/ui/shell.js";
import { pageHead, pickSeg } from "../shared/ui/components.js";
import { TasksFeature } from "../features/tasks/tasks.js";
import { CalendarFeature } from "../features/calendar/calendar.js";
import { HabitsFeature } from "../features/habits/habits.js";
import { HomeFeature } from "../features/home/home.js";
import { FocusFeature } from "../features/focus/focus.js";
import { ensureAvatar } from "../shared/ui/avatar.js";
import { SettingsFeature } from "../features/settings/settings.js";
import { ProjectsFeature } from "../features/projects/projects.js";
import { LibraryFeature } from "../features/library/library.js";
import { BitFeature } from "../features/bit/chat.js";
import { SearchFeature } from "../features/search/search.js";
import { MusicFeature } from "../features/music/feature.js";
import { AuthFeature } from "../features/auth/auth.js";
import { checkReminders } from "./reminders.js";
import { chrome, confetti, modeSwitch, sideMini, storageNotice } from "./chrome.js";

// ===================== utilidades =====================

// Version shown in Settings, read from the ?v= this module was loaded with, so it never drifts.
var APP_VERSION = new URL(import.meta.url).searchParams.get("v") || "dev";
// Dates and times live in util.js (U).
var esc = U.esc, COLORS = U.COLORS, dkey = U.dkey, hm = U.hm, mmss = U.mmss, longDate = U.longDate, cap = U.cap;

// Small UI helpers live in ui.js (UI).
var toast = UI.toast, openModal = UI.openModal, closeModal = UI.closeModal;

// The icon set lives in icons.js (ICONS).
var icon = ICONS.icon;
$$("[data-icon]").forEach(function (el) { el.innerHTML = icon(el.getAttribute("data-icon")); });

// ===================== tema =====================
// Theme lives in theme.js (THEME).
var applyBg = THEME.applyBg, applyTheme = THEME.applyTheme;

// Wiring between layers (dependency inversion): core exposes hooks, the app plugs in the UI.
Store.onChange(function () { Sync.soon(); });
Shell.render = function () { render(); };
Shell.route = function () { return route; };
// Force the next render to rebuild the view even if the route is unchanged.
Shell.reroute = function () { route = ""; };
Shell.version = APP_VERSION;
Shell.chrome = function () { chrome(); };
Sync.hooks.notice = function (msg, ms) { UI.toast(msg, ms); };
Sync.hooks.onSignedOut = function () { showAuth(); };
Sync.hooks.onDataChanged = function () { applySynced(); if (appOn) { syncLang(); chrome(); render(); } };

// ===================== sonido / notificaciones =====================
// Sound and notifications live in sound.js (SOUND).
var unlockAudio = SOUND.unlockAudio, notify = SOUND.notify;

// ===================== mascota "Bit" =====================
// The mascot lives in bit.js (BIT).
var botSVG = BIT.botSVG, currentBotState = BIT.currentBotState, refreshBots = BIT.refreshBots, celebrate = BIT.celebrate, welcomeOnce = BIT.welcomeOnce, userName = BIT.userName, quote = BIT.quote;

// ===================== consultas =====================
// The data queries live in queries.js (Q).
var taskDueMs = Q.taskDueMs, tasksOpen = Q.tasksOpen, tasksLate = Q.tasksLate, tasksToday = Q.tasksToday, classes = Q.classes, events = Q.events, nextItem = Q.nextItem, pomosToday = Q.pomosToday;

// ===================== pomodoro =====================
// The timer lives in timer.js (Timer).

Timer.hooks.render = render;
Timer.hooks.bots = refreshBots;
Timer.hooks.celebrate = celebrate;
Timer.hooks.confetti = confetti;
Timer.hooks.pomosToday = pomosToday;
Timer.hooks.unlockAudio = SOUND.unlockAudio; Timer.hooks.chime = SOUND.chime; Timer.hooks.notify = SOUND.notify;

// ===================== Google Calendar / .ics =====================
// Calendar links and the .ics export live in ics.js (ICS).

ICS.hooks.classes = classes; ICS.hooks.events = events; ICS.hooks.tasks = tasksOpen;
ICS.hooks.settings = S; ICS.hooks.download = download;

// ===================== pantalla de inicio de sesión =====================
var appOn = false;
function showAuth(mode) {
  AuthFeature.stopLandingLive();
  appOn = false; $("#landing").classList.add("hidden"); $("#app").classList.add("hidden"); $("#auth").classList.remove("hidden"); AuthFeature.renderAuth(mode);
}
function showApp() {
  AuthFeature.stopLandingLive();
  $("#landing").classList.add("hidden"); $("#landing").innerHTML = "";
  $("#auth").classList.add("hidden"); $("#auth").innerHTML = ""; $("#app").classList.remove("hidden"); appOn = true; Sync.push.check();
  syncLang(); chrome(); render(); Sync.run();
}
function showLanding() {
  appOn = false;
  $("#app").classList.add("hidden"); $("#auth").classList.add("hidden"); $("#auth").innerHTML = "";
  $("#landing").classList.remove("hidden"); AuthFeature.renderLanding();
}

// ===================== vistas =====================
var route = "inicio";
var views = {};
// data-action handlers contributed by the features (see FEATURES below).
var featureActions = {};
// Each feature exports { views, actions }; the app routes to its views and dispatches its actions.
var FEATURES = [TasksFeature, CalendarFeature, HabitsFeature, HomeFeature, FocusFeature, SettingsFeature, ProjectsFeature, LibraryFeature, BitFeature, SearchFeature, AuthFeature, MusicFeature];
FEATURES.forEach(function (f) { Object.assign(views, f.views || {}); Object.assign(featureActions, f.actions || {}); });
Shell.provide("auth.show", function (mode) { showAuth(mode); });
Shell.provide("app.show", function () { showApp(); });

// ===================== modo reloj =====================
// The clock mode lives in clock.js (CLOCK).
var aodEnter = CLOCK.aodEnter, aodExit = CLOCK.aodExit, aodTick = CLOCK.aodTick, aodShift = CLOCK.aodShift, requestWake = CLOCK.requestWake;
CLOCK.hooks.musicPlaying = function () { return !!Lofi.playing; };
CLOCK.hooks.botSVG = botSVG; CLOCK.hooks.currentBotState = currentBotState;
CLOCK.hooks.nextItem = nextItem; CLOCK.hooks.tasksOpen = tasksOpen; CLOCK.hooks.quote = quote;

// ===================== música =====================
// The music player and panel live in music.js (MUSIC).

var musicUI = MUSIC.musicUI, togglePanel = MUSIC.togglePanel, musicToggle = MUSIC.musicToggle;
MUSIC.hooks.onRender = render;

function render() {
  if (!appOn) return;
  var r = (location.hash || "#inicio").slice(1); if (r === "horario") r = "calendario"; if (!views[r]) r = "inicio";
  if (r === route && $("#view [data-keep]") && ($("#view [data-keep-always]") || (document.activeElement && document.activeElement.closest && document.activeElement.closest("[data-keep]")))) { clock(); return; }
  var changed = r !== route; route = r;
  var v = $("#view"), y = window.scrollY;
  v.innerHTML = views[r]();
  if (changed) { v.style.animation = "none"; v.offsetHeight; v.style.animation = ""; window.scrollTo(0, 0); } else window.scrollTo(0, y);
  $$("[data-route]").forEach(function (a) { a.classList.toggle("active", a.getAttribute("data-route") === r); });
  var n = tasksLate().length + tasksToday().length, nc = $("#navCount"); nc.textContent = n; nc.classList.toggle("hidden", !n);
  FEATURES.forEach(function (f) { if (f.mounted) f.mounted(r, changed); });
  clock();
}
function clock() {
  var now = new Date();
  $("#hDate").innerHTML = esc(cap(longDate(now))) + " · <b>" + hm(now) + "</b>";
  var st = Timer.st, mini = $("#tbMini");
  mini.classList.toggle("hidden", !st.running); if (st.running) mini.textContent = (st.mode === "focus" ? T("focus") : T("aod_break")) + " " + mmss(Timer.remaining());
  var ht = $("#homeTimer"); if (ht) ht.textContent = mmss(Timer.remaining());
  FEATURES.forEach(function (f) { if (f.tick) f.tick(route, now); });
  if (CLOCK.on()) aodTick();
}
function syncLang() { var l = S().lang; if (l && l !== I18N.lang) { I18N.set(l); if (appOn) chrome(); } }

// Markdown lives in md.js (MD).

// ---- más (móvil) ----
views.mas = function () {
  var items = [["#proyectos", "board", "nav_projects", "sub_projects"], ["#notas", "folder", "nav_notes", "sub_notes"], ["#habitos", "habits", "nav_habits", "sub_habits"], ["#ajustes", "settings", "nav_settings", "sub_settings"]];
  return pageHead(T("nav_more")) + '<div class="more-mode">' + modeSwitch() + "</div>" + '<div class="more-grid">' + items.map(function (x) { return '<a class="more-item" href="' + x[0] + '">' + icon(x[1]) + "<b>" + T(x[2]) + "</b><span>" + T(x[3]) + "</span></a>"; }).join("") +
    '<button class="more-item" data-action="music-panel">' + icon("music") + "<b>" + T("music") + "</b><span>" + T("all_music") + "</span></button></div>";
};

// Another device changed the photo or the look: take it; features take their own data (#36).
function applySynced() {
  ensureAvatar();
  FEATURES.forEach(function (f) { if (f.synced) f.synced(); });
  var s = S(), look = false;
  [["theme", "es.theme"], ["bg", "es.bg"], ["accent", "es.accent"]].forEach(function (k) {
    if (typeof s[k[0]] === "string" && s[k[0]] && LS.getItem(k[1]) !== s[k[0]]) { LS.setItem(k[1], s[k[0]]); look = true; }
  });
  if (look) applyTheme();
}

document.addEventListener("click", function (e) {
  unlockAudio();
  if (MUSIC.isOpen() && !e.target.closest("#musicPanel") && !e.target.closest('[data-action="music-panel"]')) togglePanel(false);
  var el = e.target.closest("[data-action]"); if (!el) return;
  var a = el.getAttribute("data-action"), id = el.getAttribute("data-id");
  if (a === "aod-exit") { aodExit(); return; }
  if (el.tagName === "SELECT" || (el.tagName === "INPUT" && el.type === "file") || a === "vol") return;
  if (el.tagName === "A" && !el.getAttribute("href")) e.preventDefault();
  var fa = featureActions[a]; if (fa) { fa(el, id, e); return; }
  switch (a) {
    // cuenta
    case "landing-auth": showAuth(el.getAttribute("data-m") || "in"); break;
    case "show-landing": showLanding(); break;
    case "notice-ok":
      LS.setItem("es.notice", "1");
      var sn = $("#storageNotice"); if (sn) { sn.classList.remove("in"); setTimeout(function () { sn.remove(); }, 250); }
      break;
    case "legal": var lk = el.getAttribute("data-k"); openModal("<h2>" + T("legal_" + lk) + '</h2><div class="legal-body">' + T("legal_" + lk + "_b") + '</div><div class="modal-foot"><span class="spacer"></span><button class="btn primary" data-action="close">' + T("close") + "</button></div>"); break;
    case "guest": LS.setItem("es.guest", "1"); showApp(); break;
    case "show-auth": LS.removeItem("es.guest"); showAuth("in"); break;
    // generales
    case "side-toggle": sideMini(); break;
    case "aod": aodEnter(); break;
    case "fullscreen": toggleFullscreen(); break;
    case "tip-x": LS.setItem("es.tip." + el.getAttribute("data-k"), "1"); var tp = el.closest(".tip"); if (tp) tp.remove(); break;
    case "lang": I18N.set(el.getAttribute("data-l")); if (appOn) { setS({ lang: I18N.lang }); Sync.setLang(I18N.lang); chrome(); render(); } else if (!$("#landing").classList.contains("hidden")) AuthFeature.renderLanding(); else AuthFeature.renderAuth(AuthFeature.mode()); break;
    case "prio": pickSeg(el); break;
    case "color": el.parentNode.setAttribute("data-color", el.getAttribute("data-c")); pickSeg(el); break;
    case "icon": $("#hIcon").setAttribute("data-icon", el.getAttribute("data-i")); pickSeg(el); break;
    case "close": closeModal(); break;
  }
});
$("#modal").addEventListener("click", function (e) { if (e.target.id === "modal") closeModal(); });
document.addEventListener("keydown", function (e) {
  if (e.key === "Escape") { if (CLOCK.on()) aodExit(); else closeModal(); }
  if (!appOn || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
  if (e.key === " " && route === "foco") { e.preventDefault(); Timer.st.running ? Timer.pause() : Timer.start(); }
  if (CLOCK.on() && (e.key === "r" || e.key === "R")) aodExit();
  if (e.key === "m" || e.key === "M") musicToggle();
});
window.addEventListener("hashchange", render);
// Reminders when Estudio is closed (#41).
Sync.push.changed = function () { if (appOn) render(); };
document.addEventListener("visibilitychange", function () { if (!document.hidden && appOn) { Timer.tick(); Sync.run(); if (CLOCK.on()) requestWake(); render(); } });
window.addEventListener("online", function () { Sync.run(); });

var lastMin = -1;
setInterval(function () {
  var ac = document.getElementById("authClock"); if (ac) ac.textContent = hm(new Date());
  if (!appOn) return;
  Timer.tick(); clock();
  var m = new Date().getMinutes();
  if (m !== lastMin) { lastMin = m; checkReminders(); refreshBots(); applyBg(); if (CLOCK.on()) aodShift(); }
}, 500);
setInterval(function () { Sync.run(); }, 60000);
if ("serviceWorker" in navigator && location.protocol !== "file:") navigator.serviceWorker.register("sw.js").catch(function (e) { console.warn("sw", e); });

// ===================== arranque =====================
applyTheme();
try { storageNotice(); } catch (e) { console.warn("notice", e); }
// Connecting Spotify also redirects back here, but it is not an Estudio sign-in.
SPOTIFY.callback().then(function (handled) { return handled ? "spotify" : AuthFeature.readAuthRedirect(); }).then(function (type) {
  if (Sync.session || LS.getItem("es.guest")) {
    showApp();
    if (type !== "recovery") AuthFeature.greet(type === "login" || type === "signup" || type === "magiclink");
    if (type === "recovery") AuthFeature.newPasswordForm();
    else if (type === "signup" || type === "magiclink") toast(T("confirmed"), 3500);
  } else if (type) showAuth("in");
  else { showLanding(); try { welcomeOnce(); } catch (e) { console.warn("welcome", e); } }
});

// Hooks for the end-to-end tests and for debugging in the console. Nothing in the app reads them.
window.Sync = Sync;
window.MD = MD;
window.Store = Store;
window.Lofi = Lofi;
