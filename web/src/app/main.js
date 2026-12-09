/* Estudio v5 — app de estudio. Sin dependencias; compatible con Safari de iOS 15.
   Textos en i18n.js (inglés por defecto, español, portugués). */
import { BIT } from "../shared/ui/bit.js";
import { CLOCK } from "../features/focus/clock.js";
import { ESTUDIO_CONFIG as CFG } from "../core/config.js";
import { I18N, T } from "../core/i18n.js";
import { ICONS } from "../shared/ui/icons.js";
import { ICS } from "../core/ics.js";
import { Lofi } from "../features/music/lofi.js";
import { MD } from "../shared/ui/md.js";
import { MUSIC } from "../features/music/music.js";
import { Q, docTitle, docs, folderPath, folders, notes, projById, projects, taskStatus } from "../core/queries.js";
import { SOUND } from "../shared/ui/sound.js";
import { SPOTIFY } from "../features/music/spotify.js";
import { ChatSync, S, Store, setS } from "../core/store.js";
import { Sync } from "../core/sync.js";
import { THEME } from "../shared/ui/theme.js";
import { TIMER as Timer } from "../core/timer.js";
import { UI } from "../shared/ui/ui.js";
import { U } from "../core/util.js";
import { $, $$, LS, download, fileName } from "../shared/ui/dom.js";
import { Shell } from "../shared/ui/shell.js";
import { pageHead, pickSeg, providerMark } from "../shared/ui/components.js";
import { TasksFeature } from "../features/tasks/tasks.js";
import { CalendarFeature } from "../features/calendar/calendar.js";
import { HabitsFeature } from "../features/habits/habits.js";
import { HomeFeature } from "../features/home/home.js";
import { FocusFeature } from "../features/focus/focus.js";
import { avatarInner, ensureAvatar, handle } from "../shared/ui/avatar.js";
import { SettingsFeature } from "../features/settings/settings.js";
import { ProjectsFeature } from "../features/projects/projects.js";
import { DIAGRAMS, docIcon } from "../core/diagrams.js";
import { LibraryFeature } from "../features/library/library.js";

// ===================== utilidades =====================

// Version shown in Settings, read from the ?v= this module was loaded with, so it never drifts.
var APP_VERSION = new URL(import.meta.url).searchParams.get("v") || "dev";
// Dates and times live in util.js (U).
var esc = U.esc, COLORS = U.COLORS, pad = U.pad, dkey = U.dkey, hm = U.hm, parseDay = U.parseDay, addDays = U.addDays, mmss = U.mmss,
  toMin = U.toMin, fromMin = U.fromMin, dur = U.dur, fmt = U.fmt, dayName = U.dayName,
  longDate = U.longDate, cap = U.cap, relDay = U.relDay;

// Small UI helpers live in ui.js (UI).
var toast = UI.toast, openModal = UI.openModal, closeModal = UI.closeModal, confirmed = UI.confirmed;

// íconos (geometría estilo Lucide, licencia ISC)
// The icon set lives in icons.js (ICONS).
var icon = ICONS.icon;
$$("[data-icon]").forEach(function (el) { el.innerHTML = icon(el.getAttribute("data-icon")); });

// ===================== almacenamiento local =====================
// The store, settings and defaults live in store.js (Store, S, setS, DEFAULTS).

// ===================== tema =====================
// Theme lives in theme.js (THEME).
var theme = THEME.theme, BGS = THEME.BGS, ACCENTS = THEME.ACCENTS, bgName = THEME.bgName,
  accentName = THEME.accentName, applyBg = THEME.applyBg, applyTheme = THEME.applyTheme;
// Sidebar that folds down to icons; the choice is remembered.
function sideMini(on) {
  var h = document.documentElement; if (on === undefined) on = !h.classList.contains("side-mini");
  h.classList.toggle("side-mini", on); LS.setItem("es.side", on ? "mini" : "");
  var b = $("#sideToggle"); if (b) { b.innerHTML = icon(on ? "panelopen" : "panelclose"); b.title = T(on ? "side_open" : "side_close") + " (Ctrl B)"; }
}
function sideTitles() {
  $$(".sidebar .nav a").forEach(function (a) { var lb = $(".lb", a); if (lb) a.title = lb.textContent; });
  var b = $("#sideToggle"); if (b && !b.innerHTML) sideMini(document.documentElement.classList.contains("side-mini"));
}
document.addEventListener("keydown", function (e) { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "b" && !/INPUT|TEXTAREA/.test((document.activeElement || {}).tagName || "") && window.innerWidth > 900) { e.preventDefault(); sideMini(); } });
function modeSwitch() {
  var m = S().mode || "student";
  return '<div class="mode-sw" role="group" aria-label="' + T("mode") + '">' + [["student", "habits"], ["engineer", "code"]].map(function (x) { return '<button class="' + (m === x[0] ? "on" : "") + '" data-action="set-mode" data-m="' + x[0] + '" title="' + T("mode_" + x[0] + "_d") + '">' + icon(x[1]) + "<span>" + T("mode_" + x[0]) + "</span></button>"; }).join("") + "</div>";
}
function applyMode() {
  var eng = (S().mode || "student") === "engineer";
  document.documentElement.classList.toggle("mode-engineer", eng);
  var ms = $("#modeSw"); if (ms) ms.innerHTML = modeSwitch();
  var nav = $("#nav"); if (!nav) return;
  var order = eng ? ["inicio", "foco", "tareas", "proyectos", "notas", "calendario", "habitos"] : ["inicio", "foco", "tareas", "calendario", "proyectos", "notas", "habitos"];
  order.forEach(function (r) { var a = $('[data-route="' + r + '"]', nav); if (a) nav.appendChild(a); });
}

// ===================== cuenta y sincronización (Supabase) =====================
// The Supabase layer lives in sync.js (Sync).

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
var unlockAudio = SOUND.unlockAudio, chime = SOUND.chime, notify = SOUND.notify;
function confetti() {
  for (var i = 0; i < 40; i++) {
    var c = document.createElement("i"); c.className = "confetti";
    c.style.left = Math.random() * 100 + "vw"; c.style.background = COLORS[i % COLORS.length];
    c.style.animationDuration = 1.6 + Math.random() * 1.6 + "s"; c.style.animationDelay = Math.random() * 0.4 + "s";
    document.body.appendChild(c); setTimeout(function (el) { el.remove(); }.bind(null, c), 3800);
  }
}

// ===================== mascota "Bit" =====================
// The mascot lives in bit.js (BIT).
var botSVG = BIT.botSVG, currentBotState = BIT.currentBotState, refreshBots = BIT.refreshBots,
  celebrate = BIT.celebrate, welcomeOnce = BIT.welcomeOnce, welcomeNow = BIT.welcome,
  greeting = BIT.greeting, userName = BIT.userName, firstName = BIT.firstName, botLine = BIT.botLine, quote = BIT.quote;

// ===================== consultas =====================
// The data queries live in queries.js (Q).
var tasks = Q.tasks, taskDueMs = Q.taskDueMs, tasksOpen = Q.tasksOpen, tasksLate = Q.tasksLate, tasksToday = Q.tasksToday, weekStart = Q.weekStart, tasksThisWeek = Q.tasksThisWeek, classes = Q.classes, events = Q.events, dayBlocks = Q.dayBlocks, nextItem = Q.nextItem, freeSlots = Q.freeSlots, sessions = Q.sessions, pomosOn = Q.pomosOn, pomosToday = Q.pomosToday, minutesOn = Q.minutesOn, habits = Q.habits, streak = Q.streak, studyStreak = Q.studyStreak;

// ===================== pomodoro =====================
// ===================== pomodoro =====================
// The timer lives in timer.js (Timer).

Timer.hooks.render = render;
Timer.hooks.bots = refreshBots;
Timer.hooks.celebrate = celebrate;
Timer.hooks.confetti = confetti;
Timer.hooks.pomosToday = pomosToday;
Timer.hooks.unlockAudio = SOUND.unlockAudio; Timer.hooks.chime = SOUND.chime; Timer.hooks.notify = SOUND.notify;

// ===================== recordatorios =====================
var notified = JSON.parse(LS.getItem("es.notified") || "{}");
function checkReminders() {
  if (Sync.push.on()) return; // the server sends them to this browser (#41)
  var s = S(), nowMs = Date.now(), k = dkey(), nx = nextItem();
  if (nx && !nx.now && nx.inMin > 0 && nx.inMin <= s.remindClass) {
    var key = "c" + nx.id + k + nx.start;
    if (!notified[key]) { notified[key] = 1; notify(T("class_in", { n: nx.inMin }), nx.title + (nx.sub ? " · " + nx.sub : "")); }
  }
  tasksOpen().forEach(function (t) {
    var left = (taskDueMs(t) - nowMs) / 60000;
    if (left > 0 && left <= s.remindTask) {
      var key2 = "t" + t.id + t.data.due + t.data.time;
      if (!notified[key2]) { notified[key2] = 1; notify(T("due_soon", { t: t.data.title }), t.data.time ? T("due_at", { t: t.data.time }) : T("due_today_s")); }
    }
  });
  LS.setItem("es.notified", JSON.stringify(notified));
}

// ===================== Google Calendar / .ics =====================
// Calendar links and the .ics export live in ics.js (ICS).
var gcalLink = ICS.gcalLink, exportICS = ICS.exportICS;
ICS.hooks.classes = classes; ICS.hooks.events = events; ICS.hooks.tasks = tasksOpen;
ICS.hooks.settings = S; ICS.hooks.download = download;

// ===================== pantalla de inicio de sesión =====================
var authMode = "in", appOn = false;
function showAuth(mode) {
  stopLandingLive();
  appOn = false; $("#landing").classList.add("hidden"); $("#app").classList.add("hidden"); $("#auth").classList.remove("hidden"); renderAuth(mode || authMode);
}
function showApp() {
  stopLandingLive();
  $("#landing").classList.add("hidden"); $("#landing").innerHTML = "";
  $("#auth").classList.add("hidden"); $("#auth").innerHTML = ""; $("#app").classList.remove("hidden"); appOn = true; Sync.push.check();
  syncLang(); chrome(); render(); Sync.run();
}
function showLanding() {
  appOn = false;
  $("#app").classList.add("hidden"); $("#auth").classList.add("hidden"); $("#auth").innerHTML = "";
  $("#landing").classList.remove("hidden"); renderLanding();
}
function langSeg() {
  return '<div class="seg">' + I18N.langs.map(function (l) { return '<button type="button" class="' + (I18N.lang === l[0] ? "on" : "") + '" aria-pressed="' + (I18N.lang === l[0]) + '" data-action="lang" data-l="' + l[0] + '">' + l[1] + "</button>"; }).join("") + "</div>";
}
// Public page for signed-out visitors; Android and signed-in web users never see it.
function renderLanding() {
  var feats = [["focus", "feat_1"], ["calendar", "feat_2"], ["tasks", "feat_3"]].map(function (f) {
    return "<div>" + icon(f[0]) + "<span>" + T(f[1]) + "</span></div>";
  }).join("");
  $("#landing").innerHTML =
    '<header class="landing-head"><span class="brand"><span class="logo">' + icon("logo") + "</span>Estudio</span>" + langSeg() +
    '<div class="landing-actions">' +
    '<button type="button" class="btn" data-action="landing-auth" data-m="in">' + T("login") + "</button>" +
    '<button type="button" class="btn primary" data-action="landing-auth" data-m="up">' + T("signup") + "</button></div></header>" +
    '<main class="landing-hero"><section class="landing-copy">' +
    "<h1>" + T("brand_head") + "</h1><p class=\"landing-sub\">" + T("brand_tag") + "</p>" +
    '<div class="landing-cta"><button type="button" class="btn primary lg" data-action="landing-auth" data-m="up">' + T("signup") + icon("arrow") + "</button>" +
    '<button type="button" class="btn lg" data-action="landing-auth" data-m="in">' + T("login") + "</button></div>" +
    '<button type="button" class="btn ghost landing-guest" data-action="guest">' + T("offline") + "</button>" +
    '<div class="landing-feats">' + feats + "</div>" +
    "</section><section class=\"landing-art\" aria-hidden=\"true\"><div class=\"landing-bot\">" + botSVG(currentBotState()) +
    '<span class="lwave"><i></i><i></i><i></i></span></div>' +
    '<div class="landing-card"><span class="landing-ring">25:00</span><div class="landing-chat"><b class="landing-act">' + T("focus") + '</b><span class="landing-live"><i class="tdot"></i><i class="tdot"></i><i class="tdot"></i><em></em></span></div></div>' +
    "</section></main>" +
    '<footer class="landing-foot">' +
    '<div class="landing-foot-brand"><span class="brand"><span class="logo">' + icon("logo") + "</span>Estudio</span></div>" +
    '<div class="landing-foot-col"><b>' + T("footer_app") + "</b>" +
    '<button type="button" class="legal-chip" data-action="landing-auth" data-m="in">' + icon("user") + T("login") + "</button>" +
    '<button type="button" class="legal-chip" data-action="landing-auth" data-m="up">' + icon("plus") + T("signup") + "</button>" +
    '<button type="button" class="legal-chip" data-action="guest">' + icon("arrow") + T("offline") + "</button></div>" +
    '<div class="landing-foot-col"><b>' + T("footer_legal") + "</b>" +
    // Privacy and terms are real pages (Google OAuth links to them); cookies stays a short note.
    ["privacy", "terms"].map(function (k) { return '<a class="legal-chip" href="' + k + ".html?lang=" + I18N.lang + '">' + icon(k === "privacy" ? "lock" : "file") + T("legal_" + k) + "</a>"; }).join("") +
    '<button type="button" class="legal-chip" data-action="legal" data-k="cookies">' + icon("info") + T("legal_cookies") + "</button></div>" +
    '<div class="landing-foot-bottom"><span>© ' + new Date().getFullYear() + ' Estudio · ' + T("rights") + "</span><span>" + T("made_in") + "</span></div></footer>";
  startBitShow(".landing-art");
}
// A short live preview: Bit cycles through activities and types the caption like a chat.
var landingTimer = null;
function stopLandingLive() { clearInterval(landingTimer); landingTimer = null; }
function startBitShow(sel, keepMood) {
  stopLandingLive();
  var root = $(sel);
  if (!root) return;
  var acts = [
    ["focus", "25:00", "focus", "landing_live_1"],
    ["happy", "12:30", "note", "landing_live_2"],
    ["happy", "08:00", "tasks", "landing_live_3"],
    ["happy", "05:00", "short_break", "landing_live_4"]
  ], i = 0;
  var reduced = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  function paint() {
    var a = acts[i++ % acts.length];
    var bot = $(".bot", root), ring = $(".landing-ring", root), act = $(".landing-act", root), live = $(".landing-live", root);
    if (!bot || !live) { stopLandingLive(); return; }
    var em = $("em", live), txt = T(a[3]);
    if (!keepMood) {
      bot.setAttribute("class", "bot " + a[0]);
      root.classList.toggle("music", a[0] === "focus");
    }
    if (ring) ring.textContent = a[1];
    if (act) act.textContent = T(a[2]);
    live.classList.remove("done");
    clearTimeout(live._wait); clearInterval(live._t);
    em.textContent = "";
    if (reduced) { em.textContent = txt; live.classList.add("done"); return; }
    live._wait = setTimeout(function () {
      var n = 0;
      live._t = setInterval(function () {
        em.textContent = txt.slice(0, ++n);
        if (n >= txt.length) { clearInterval(live._t); live.classList.add("done"); }
      }, 26);
    }, 600);
  }
  paint();
  landingTimer = setInterval(paint, reduced ? 5200 : 4800);
}
function providerButton(p) {
  return '<button type="button" class="auth-provider" data-action="oauth" data-p="' + p + '" disabled>' + providerMark(p) +
    '<span class="provider-copy"><span class="provider-name">' + T("auth_" + p) + '</span><span class="provider-status">' + T("auth_provider_soon") + "</span></span></button>";
}
// Providers enabled in the Supabase project become real options; the rest stay disabled with a label.
function updateProviders() {
  Sync.loadProviders().then(function (on) {
    $$('[data-action="oauth"]').forEach(function (b) {
      var ok = !!on[b.getAttribute("data-p")], st = $(".provider-status", b);
      b.disabled = !ok;
      if (st) { st.textContent = ok ? "" : T("auth_provider_soon"); st.hidden = ok; }
    });
  });
}
function renderAuth(mode, notice) {
  authMode = mode; var up = mode === "up";
  var feats = [["focus", "feat_1"], ["calendar", "feat_2"], ["tasks", "feat_3"]].map(function (f) { return "<div>" + icon(f[0]) + T(f[1]) + "</div>"; }).join("");
  var langs = '<div class="seg">' + I18N.langs.map(function (l) { return '<button type="button" class="' + (I18N.lang === l[0] ? "on" : "") + '" aria-pressed="' + (I18N.lang === l[0]) + '" data-action="lang" data-l="' + l[0] + '">' + l[1] + "</button>"; }).join("") + "</div>";
  var providers = '<div class="auth-provider-grid">' + providerButton("google") + providerButton("github") + '</div><div class="divider">' + T("or") + "</div>";
  var body = notice ? '<div class="logo" style="width:44px;height:44px;border-radius:12px;margin-bottom:18px">' + icon("mail") + "</div><h1>" + notice.t + '</h1><p class="lead">' + notice.b + '</p><button type="button" class="btn primary lg block" data-action="auth-mode" data-m="in">' + T("back_login") + "</button>"
    : "<h1>" + T(up ? "auth_up_t" : "auth_in_t") + '</h1><p class="lead">' + T(up ? "auth_up_s" : "auth_in_s") + "</p>" +
    '<div class="seg"><button type="button" class="' + (up ? "" : "on") + '" aria-pressed="' + !up + '" data-action="auth-mode" data-m="in">' + T("login") + '</button><button type="button" class="' + (up ? "on" : "") + '" aria-pressed="' + up + '" data-action="auth-mode" data-m="up">' + T("signup") + "</button></div>" + providers +
    (up ? '<label class="f" for="authName">' + T("your_name") + '</label><div class="input-ic">' + icon("user") + '<input id="authName" autocomplete="name" maxlength="40"></div>' : "") +
    '<label class="f" for="authEmail">' + T("email") + '</label><div class="input-ic">' + icon("mail") + '<input id="authEmail" type="email" autocomplete="email" inputmode="email" placeholder="' + T("email_ph") + '"></div>' +
    '<label class="f" for="authPw">' + T("password") + '</label><div class="pw-wrap input-ic">' + icon("lock") + '<input id="authPw" type="password" minlength="8" autocomplete="' + (up ? "new-password" : "current-password") + '"><button type="button" data-action="pw-toggle">' + T("show") + "</button></div>" +
    (up ? "" : '<div class="auth-links"><span></span><button type="button" class="linkbtn" data-action="forgot">' + T("forgot") + "</button></div>") +
    '<button type="submit" class="btn primary lg block" id="authSubmit" style="margin-top:20px">' + T(up ? "signup" : "login") + icon("arrow") + "</button>" +
    '<div class="divider">' + T("or") + '</div><button type="button" class="btn block" data-action="guest">' + T("offline") + "</button>" +
    '<p class="auth-legal">' + T("legal_consent").replace("{terms}", '<a href="terms.html?lang=' + I18N.lang + '">' + T("legal_terms_full") + "</a>").replace("{privacy}", '<a href="privacy.html?lang=' + I18N.lang + '">' + T("legal_privacy_full") + "</a>") + "</p>";
  $("#auth").innerHTML =
    '<section class="auth-art"><button type="button" class="brand brand-home" data-action="show-landing" aria-label="' + T("back_home") + '"><span class="logo">' + icon("logo") + "</span>Estudio</button>" +
    "<div><h2>" + T("brand_head") + "</h2><p>" + T("brand_tag") + '</p><div class="feats">' + feats + "</div></div>" +
    '<div class="auth-preview music"><div class="landing-bot">' + botSVG("focus") + '<span class="lwave"><i></i><i></i><i></i></span></div><div class="landing-chat"><div class="t" id="authClock">' + hm(new Date()) + '</div><span class="landing-live"><i class="tdot"></i><i class="tdot"></i><i class="tdot"></i><em></em></span></div></div></section>' +
    '<section class="auth-side"><div class="auth-top"><button type="button" class="btn small back-home" data-action="show-landing">' + icon("left") + T("back_home") + "</button>" + langs + '</div><form class="auth-form" id="authForm" novalidate><button type="button" class="auth-mbrand brand-home" data-action="show-landing" aria-label="' + T("back_home") + '"><span class="logo">' + icon("logo") + "</span>Estudio</button>" + body + "</form></section>";
  updateProviders();
  startBitShow(".auth-preview", true);
}
function doAuth() {
  var em = ($("#authEmail").value || "").trim(), pw = $("#authPw").value, nm = $("#authName") ? $("#authName").value.trim() : "", btn = $("#authSubmit");
  if (!/^\S+@\S+\.\S+$/.test(em) || pw.length < 8) { toast(T("t_cred")); return; }
  btn.disabled = true;
  var p = authMode === "up"
    ? Sync.signUp(em, pw, nm).then(function (res) {
      if (nm) setS({ name: nm });
      if (res === "in") { toast(T("t_created")); enterApp(); }
      else renderAuth("in", { t: T("check_email"), b: T("check_email_b", { e: esc(em) }) });
    })
    : Sync.signIn(em, pw).then(function () { toast(T("t_signed_in")); enterApp(); });
  p.catch(function (err) { btn.disabled = false; toast(/invalid login/i.test(err.message) ? T("t_bad_login") : /not confirmed/i.test(err.message) ? T("t_confirm_first") : err.message, 4500); });
}
function enterApp() { LS.removeItem("es.guest"); showApp(); greet(true); }
// Bit's welcome once someone is signed in (#86): right after each sign-in, and on the
// first load of a browser session when the session was restored. Token refreshes and
// moving around the app never get here. The name is escaped; nothing personal is shown
// before authentication.
function greet(justSignedIn) {
  if (!Sync.session) { welcomeOnce(); return; }
  var owner = Sync.session.user.id + ":" + Sync.space(), seen = [];
  try { seen = JSON.parse(LS.getItem("es.greeted") || "[]"); } catch (e) { seen = []; }
  var first = seen.indexOf(owner) < 0, n = firstName();
  if (first) { seen.push(owner); LS.setItem("es.greeted", JSON.stringify(seen.slice(-20))); }
  var title = n ? T(first ? "welcome_first" : "welcome_back", { n: "<b>" + esc(n) + "</b>" }) : T(first ? "welcome_first_anon" : "welcome_back_anon");
  try { (justSignedIn ? welcomeNow : welcomeOnce)(title); } catch (e) { console.warn("welcome", e); }
}
function readAuthRedirect() { // OAuth vuelve con ?code=; el enlace del correo, con #access_token=...
  return SPOTIFY.callback().then(function (handled) {
    if (handled) return "spotify"; // connecting Spotify is not an Estudio sign-in
    return Sync.oauthCallback().then(function (type) {
      if (type) return type;
      var h = location.hash.slice(1); if (!/access_token=|error_description=/.test(h)) return null;
      var p = {}; h.split("&").forEach(function (kv) { var i = kv.indexOf("="); p[decodeURIComponent(kv.slice(0, i))] = decodeURIComponent((kv.slice(i + 1) || "").replace(/\+/g, " ")); });
      history.replaceState(null, "", location.pathname + "#inicio");
      if (p.error_description) { setTimeout(function () { toast(/access_denied|cancel/i.test(p.error_description) ? T("auth_cancelled") : T("auth_err"), 4500); }, 300); return "error"; }
      return Sync.fromRedirect(p).then(function () { return p.type || "login"; }).catch(function () { return "error"; });
    });
  });
}
function newPasswordForm() {
  openModal("<h2>" + T("new_pw_t") + '</h2><label class="f">' + T("password") + '</label><input id="npw" type="password" minlength="8" autocomplete="new-password">' +
    '<div class="modal-foot"><span class="spacer"></span><button class="btn primary" data-action="save-pw">' + T("save") + "</button></div>");
}

// ===================== vistas =====================
var route = "inicio";
var views = {};
// data-action handlers contributed by the features (see FEATURES below).
var featureActions = {};
// Each feature exports { views, actions }; the app routes to its views and dispatches its actions.
var FEATURES = [TasksFeature, CalendarFeature, HabitsFeature, HomeFeature, FocusFeature, SettingsFeature, ProjectsFeature, LibraryFeature];
FEATURES.forEach(function (f) { Object.assign(views, f.views || {}); Object.assign(featureActions, f.actions || {}); });
function taskForm(t, preset) { return Shell.command("tasks.form", t, preset); }
Shell.provide("music.player", function (big) { return playerHTML(big); });
Shell.provide("music.rainOn", function () { return !!Lofi.rain; });
Shell.provide("auth.show", function (mode) { showAuth(mode); });
function projectForm(p) { return Shell.command("projects.form", p); }
function eventForm(ev, preset) { return Shell.command("calendar.eventForm", ev, preset); }

// ===================== modo reloj =====================
// The clock mode lives in clock.js (CLOCK).
var aodEnter = CLOCK.aodEnter, aodExit = CLOCK.aodExit, aodTick = CLOCK.aodTick, aodShift = CLOCK.aodShift, requestWake = CLOCK.requestWake;
CLOCK.hooks.musicPlaying = function () { return !!Lofi.playing; };
CLOCK.hooks.botSVG = botSVG; CLOCK.hooks.currentBotState = currentBotState;
CLOCK.hooks.nextItem = nextItem; CLOCK.hooks.tasksOpen = tasksOpen; CLOCK.hooks.quote = quote;

// ===================== música =====================
// The music player and panel live in music.js (MUSIC).

var musicUI = MUSIC.musicUI, togglePanel = MUSIC.togglePanel, musicToggle = MUSIC.musicToggle,
  musicStep = MUSIC.musicStep, setVol = MUSIC.setVol, playerHTML = MUSIC.playerHTML, stopRadio = MUSIC.stopRadio;
MUSIC.hooks.onRender = render;

// ===================== render =====================
var NAV = { inicio: "nav_home", foco: "nav_focus", tareas: "nav_tasks", calendario: "nav_cal", proyectos: "nav_projects", notas: "nav_notes", pizarra: "nav_board", habitos: "nav_habits", ajustes: "nav_settings", mas: "nav_more" };
function chrome() {
  $$("[data-route]").forEach(function (a) { var r = a.getAttribute("data-route"), lb = $(".lb", a); if (lb) lb.textContent = T(NAV[r]); a.setAttribute("aria-label", T(NAV[r])); });
  applyMode(); sideTitles();
  $("#navTools").textContent = T("tools"); var tbs = $("#tbSearch"); if (tbs) tbs.textContent = T("search"); $("#navMusic").textContent = T("music");
  var ses = Sync.session;
  $("#hAvatar").innerHTML = avatarInner();
  $("#userCard").innerHTML = '<span class="avatar">' + avatarInner() + '</span><span class="u"><b>' + esc(ses ? userName() || ses.user.email.split("@")[0] : T("guest_short")) + "</b><span>" + esc(ses ? handle() || ses.user.email : T("sign_in_btn")) + "</span></span>";
  musicUI();
}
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
  if (route === "foco") {
    var rt = $("#ringTime"), rp = $("#ringProg");
    if (rt) rt.textContent = mmss(Timer.remaining());
    if (rp) { var C = 2 * Math.PI * 140; rp.setAttribute("stroke-dashoffset", C * (1 - Math.max(0, Math.min(1, Timer.remaining() / Timer.dur(st.mode))))); }
  }
  FEATURES.forEach(function (f) { if (f.tick) f.tick(route, now); });
  if (CLOCK.on()) aodTick();
}
function syncLang() { var l = S().lang; if (l && l !== I18N.lang) { I18N.set(l); if (appOn) chrome(); } }

// Markdown lives in md.js (MD).
var mdInline = MD.inline, mdLite = MD.lite, mdNote = MD.note, mdStrip = MD.stripTitle;

// ---- más (móvil) ----
views.mas = function () {
  var items = [["#proyectos", "board", "nav_projects", "sub_projects"], ["#notas", "folder", "nav_notes", "sub_notes"], ["#habitos", "habits", "nav_habits", "sub_habits"], ["#ajustes", "settings", "nav_settings", "sub_settings"]];
  return pageHead(T("nav_more")) + '<div class="more-mode">' + modeSwitch() + "</div>" + '<div class="more-grid">' + items.map(function (x) { return '<a class="more-item" href="' + x[0] + '">' + icon(x[1]) + "<b>" + T(x[2]) + "</b><span>" + T(x[3]) + "</span></a>"; }).join("") +
    '<button class="more-item" data-action="music-panel">' + icon("music") + "<b>" + T("music") + "</b><span>" + T("all_music") + "</span></button></div>";
};

// ===================== Bit con IA =====================
// El chat se guarda en este dispositivo. Los mensajes van a la función "bit" de Supabase, que llama al modelo.
var Chat = { msgs: JSON.parse(LS.getItem("es.chat") || "[]"), busy: false, file: null, open: false };
function chatSave() {
  if (Chat.msgs.length > 80) Chat.msgs = Chat.msgs.slice(firstUserText(Chat.msgs.length - 60));
  LS.setItem("es.chat", JSON.stringify(Chat.msgs));
  if (!Chat.busy) ChatSync.save(Chat.msgs); // the other devices get the finished turn (#36)
}
// Another device changed the chat or the look: take it (#36).
function applySynced() {
  ensureAvatar();
  var x = ChatSync.incoming();
  if (x && !Chat.busy) {
    Chat.msgs = x.deleted ? [] : ChatSync.toMsgs(x.data.msgs);
    LS.setItem("es.chat", JSON.stringify(Chat.msgs)); ChatSync.seen(x); drawChat();
  } else if (!LS.getItem("es.chat") && Chat.msgs.length && !Chat.busy) {
    Chat.msgs = []; drawChat(); // the account changed and its local chat was wiped
  }
  var s = S(), look = false;
  [["theme", "es.theme"], ["bg", "es.bg"], ["accent", "es.accent"]].forEach(function (k) {
    if (typeof s[k[0]] === "string" && s[k[0]] && LS.getItem(k[1]) !== s[k[0]]) { LS.setItem(k[1], s[k[0]]); look = true; }
  });
  if (look) applyTheme();
}
function firstUserText(from) { for (var i = Math.max(0, from); i < Chat.msgs.length; i++) { var m = Chat.msgs[i]; if (m.role === "user" && !(Array.isArray(m.content) && m.content[0] && m.content[0].type === "tool_result")) return i; } return 0; }
function bitContext() {
  var now = new Date(), lines = [];
  lines.push("Today: " + dkey() + " (" + fmt(now, { weekday: "long" }) + "), time " + hm(now) + ", time zone " + (Intl.DateTimeFormat().resolvedOptions().timeZone || "") + ". App language: " + I18N.lang + ". Mode: " + (S().mode || "student") + "." + (firstName() ? " The user is called " + firstName() + ": call them that." : ""));
  var open = tasksOpen().slice(0, 120);
  lines.push("Open tasks (" + open.length + "):");
  open.forEach(function (t) { var d = t.data, p = projById(d.project); lines.push("- id=" + t.id + " | " + d.title + (d.due ? " | due " + d.due + (d.time ? " " + d.time : "") : "") + (d.subject ? " | subject " + d.subject : "") + (p ? " | project " + p.data.name : "") + " | " + taskStatus(t) + " | prio " + (d.prio || 2)); });
  var ps = projects(); if (ps.length) lines.push("Projects: " + ps.map(function (p) { return p.data.name; }).join("; "));
  var dd = docs().slice(0, 150);
  if (dd.length) { lines.push("Documents (" + dd.length + "), use read_note to see a note's content:"); dd.forEach(function (x) { var fp = folderPath(x.data.folder).map(function (f) { return f.data.name; }).join("/"); lines.push("- id=" + x.id + " | " + x.kind + (x.kind === "diagram" ? ":" + (x.data.type || "") : "") + " | " + docTitle(x) + (fp ? " | folder " + fp : "")); }); }
  var fs = folders(); if (fs.length) lines.push("Folders: " + fs.map(function (f) { return folderPath(f.id).map(function (x) { return x.data.name; }).join("/"); }).join("; "));
  var subj = {}; tasks().forEach(function (t) { if (t.data.subject) subj[t.data.subject] = 1; }); classes().forEach(function (c) { subj[c.data.name] = 1; });
  if (Object.keys(subj).length) lines.push("Subjects: " + Object.keys(subj).join("; "));
  var cl = classes(); if (cl.length) lines.push("Weekly classes: " + cl.map(function (c) { return c.data.name + " " + ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][c.data.day] + " " + c.data.start + "-" + c.data.end; }).join("; "));
  var a = dkey(), b = dkey(addDays(new Date(), 14)), evs = events().filter(function (e) { return e.data.date >= a && e.data.date <= b; }).sort(function (x, y) { return (x.data.date + x.data.start).localeCompare(y.data.date + y.data.start); });
  if (evs.length) lines.push("Calendar next 14 days: " + evs.map(function (e) { return e.data.date + " " + e.data.start + "-" + e.data.end + " " + e.data.title + " (" + (e.data.type || "study") + ")"; }).join("; "));
  return "<context>\n" + lines.join("\n") + "\n</context>";
}
// --- aplicar las acciones que pide el modelo ---
function projByName(name, create) {
  if (!name) return ""; var n = name.trim().toLowerCase();
  var p = projects().filter(function (x) { return (x.data.name || "").trim().toLowerCase() === n; })[0];
  if (!p && create) p = Store.put("project", { name: name.trim(), desc: "", color: COLORS[projects().length % COLORS.length], order: projects().length });
  return p ? p.id : "";
}
function folderByPath(path) {
  if (!path) return ""; var parent = "";
  String(path).split("/").map(function (x) { return x.trim(); }).filter(Boolean).forEach(function (name) {
    var f = folders().filter(function (x) { return (x.data.parent || "") === parent && (x.data.name || "").toLowerCase() === name.toLowerCase(); })[0];
    if (!f) f = Store.put("folder", { name: name, parent: parent });
    parent = f.id;
  });
  return parent;
}
var DATE_RE = /^\d{4}-\d{2}-\d{2}$/, TIME_RE = /^\d{2}:\d{2}$/;
function applyTool(name, inp) {
  inp = inp || {};
  function str(v) { return typeof v === "string" ? v.trim() : ""; }
  switch (name) {
    case "create_task":
      if (!str(inp.title)) return { ok: false, msg: "title is required" };
      var st = inp.status === "doing" ? "doing" : "todo";
      var t = Store.put("task", { title: str(inp.title), subject: str(inp.subject), due: DATE_RE.test(inp.due) ? inp.due : "", time: TIME_RE.test(inp.time) ? inp.time : "", prio: [1, 2, 3].indexOf(inp.priority) >= 0 ? inp.priority : 2, notes: str(inp.notes), project: projByName(str(inp.project), true), status: st, done: false });
      return { ok: true, msg: "created task id=" + t.id, card: { ic: "tasks", t: T("bit_task"), s: t.data.title + (t.data.due ? " · " + relDay(t.data.due) + (t.data.time ? " " + t.data.time : "") : ""), href: "#tareas" } };
    case "update_task": case "complete_task":
      var x = Store.get(str(inp.id)); if (!x || x.kind !== "task") return { ok: false, msg: "no task with that id" };
      var ch = {};
      if (name === "complete_task" || inp.status === "done") { ch.done = true; ch.status = "done"; ch.doneAt = new Date().toISOString(); }
      else if (inp.status) { ch.status = inp.status; ch.done = false; ch.doneAt = ""; }
      if (str(inp.title)) ch.title = str(inp.title);
      if (typeof inp.due === "string") ch.due = DATE_RE.test(inp.due) ? inp.due : "";
      if (typeof inp.time === "string") ch.time = TIME_RE.test(inp.time) ? inp.time : "";
      if (typeof inp.subject === "string") ch.subject = str(inp.subject);
      if ([1, 2, 3].indexOf(inp.priority) >= 0) ch.prio = inp.priority;
      if (typeof inp.project === "string") ch.project = projByName(str(inp.project), true);
      if (typeof inp.notes === "string") ch.notes = inp.notes;
      Store.patch(x.id, ch);
      return { ok: true, msg: "updated", card: { ic: ch.done ? "check" : "tasks", t: T(ch.done ? "bit_done" : "bit_updated"), s: Store.get(x.id).data.title, href: "#tareas" } };
    case "create_event":
      if (!str(inp.title) || !DATE_RE.test(inp.date) || !TIME_RE.test(inp.start)) return { ok: false, msg: "title, date (YYYY-MM-DD) and start (HH:MM) are required" };
      var end = TIME_RE.test(inp.end) && toMin(inp.end) > toMin(inp.start) ? inp.end : fromMin(Math.min(toMin(inp.start) + 60, 1439));
      var ty = ["meeting", "study", "busy", "personal"].indexOf(inp.type) >= 0 ? inp.type : "study";
      var ev = Store.put("event", { title: str(inp.title), type: ty, date: inp.date, start: inp.start, end: end, color: ty === "meeting" ? COLORS[4 % COLORS.length] : COLORS[0], notes: str(inp.notes), link: /^https?:\/\//.test(str(inp.link)) ? str(inp.link) : "" });
      return { ok: true, msg: "created event id=" + ev.id, card: { ic: ty === "meeting" ? "users" : "calendar", t: T(ty === "meeting" ? "meeting" : "bit_event"), s: ev.data.title + " · " + relDay(ev.data.date) + " " + ev.data.start, href: "#calendario" } };
    case "create_project":
      if (!str(inp.name)) return { ok: false, msg: "name is required" };
      var pid = projByName(str(inp.name), true); if (str(inp.description)) Store.patch(pid, { desc: str(inp.description) });
      return { ok: true, msg: "project id=" + pid, card: { ic: "board", t: T("bit_project"), s: str(inp.name), href: "#proyectos", pid: pid } };
    case "create_note":
      if (!str(inp.title)) return { ok: false, msg: "title is required" };
      var nt = Store.put("note", { title: str(inp.title), body: typeof inp.body === "string" ? inp.body : "", folder: folderByPath(str(inp.folder)), project: projByName(str(inp.project), false), pinned: false });
      return { ok: true, msg: "created note id=" + nt.id, card: { ic: "note", t: T("bit_note"), s: nt.data.title + (inp.folder ? " · " + inp.folder : ""), doc: nt.id } };
    case "create_folder":
      var fid = folderByPath(str(inp.path)); if (!fid) return { ok: false, msg: "path is required" };
      Shell.command("library.revealFolder", fid);
      return { ok: true, msg: "folder id=" + fid, card: { ic: "folder", t: T("bit_folder"), s: str(inp.path), href: "#notas" } };
    case "create_diagram":
      var dty = DIAGRAMS[inp.type] ? inp.type : "flow"; if (!str(inp.title) || !str(inp.code)) return { ok: false, msg: "title and code are required" };
      var dg = Store.put("diagram", { title: str(inp.title), type: dty, code: String(inp.code), folder: folderByPath(str(inp.folder)), project: projByName(str(inp.project), false) });
      return { ok: true, msg: "created diagram id=" + dg.id, card: { ic: DIAGRAMS[dty].ic, t: T("bit_diagram"), s: dg.data.title + (inp.folder ? " · " + inp.folder : ""), doc: dg.id } };
    case "read_note":
      var rn = Store.get(str(inp.id)); if (!rn || ["note", "diagram", "board"].indexOf(rn.kind) < 0) return { ok: false, msg: "no document with that id" };
      if (rn.kind === "board") return { ok: true, msg: "whiteboard '" + docTitle(rn) + "' (drawing, no text)" };
      return { ok: true, msg: (rn.kind === "diagram" ? "Mermaid code:\n" + (rn.data.code || "") : String(rn.data.body || "")).slice(0, 12000) };
    case "update_note":
      var un = Store.get(str(inp.id)); if (!un || ["note", "diagram"].indexOf(un.kind) < 0) return { ok: false, msg: "no note or diagram with that id" };
      var uc = {};
      if (str(inp.title)) uc.title = str(inp.title);
      if (typeof inp.folder === "string") uc.folder = folderByPath(str(inp.folder));
      if (un.kind === "diagram" && typeof inp.body === "string") uc.code = inp.body;
      else if (typeof inp.body === "string") uc.body = inp.mode === "append" ? (un.data.body || "").replace(/\s*$/, "") + "\n\n" + inp.body : inp.body;
      Store.patch(un.id, uc); if (Shell.command("library.current") === un.id && route === "notas") render();
      return { ok: true, msg: "updated", card: { ic: "pen", t: T("bit_updated"), s: docTitle(Store.get(un.id)), doc: un.id } };
  }
  return { ok: false, msg: "unknown tool" };
}
// --- red ---
function bitCall() {
  return Sync.refresh().then(function () {
    return fetch(CFG.supabaseUrl + "/functions/v1/bit", { method: "POST", headers: { apikey: CFG.supabaseKey, Authorization: "Bearer " + Sync.session.access_token, "Content-Type": "application/json" }, body: JSON.stringify({ provider: "groq", messages: Chat.msgs.filter(function (m) { return !m.local; }).map(function (m) { return { role: m.role, content: m.content }; }) }) });
  }).then(function (r) { return r.json().then(function (j) { j._status = r.status; return j; }); });
}
function bitError(j) {
  var e = (j && j.error) || "net";
  var k = e === "missing_key" ? "bit_err_key" : e === "bad_key" ? "bit_err_badkey" : e === "rate_limited" ? "bit_err_rate" : e === "unauthorized" ? "bit_err_auth" : e === "too_long" ? "bit_err_long" : (j && j._status === 404) ? "bit_err_deploy" : "bit_err";
  Chat.msgs.push({ role: "assistant", local: true, content: [{ type: "text", text: T(k, { p: "GROQ_API_KEY" }) }] });
}
function bitLoop(rounds) {
  return bitCall().then(function (j) {
    if (!j || j.error || !j.content) { bitError(j); return; }
    if (j.stop_reason === "refusal") { Chat.msgs.push({ role: "assistant", local: true, content: [{ type: "text", text: T("bit_refusal") }] }); return; }
    Chat.msgs.push({ role: "assistant", content: j.content });
    var uses = j.content.filter(function (b) { return b.type === "tool_use"; });
    if (!uses.length) return;
    var results = [], cards = [];
    uses.forEach(function (u) { var r; try { r = applyTool(u.name, u.input); } catch (err) { r = { ok: false, msg: String(err.message || err) }; } results.push({ type: "tool_result", tool_use_id: u.id, content: r.msg, is_error: !r.ok }); if (r.card) cards.push(r.card); });
    Chat.msgs.push({ role: "user", content: results, cards: cards });
    chatSave(); render(); drawChat();
    if (rounds > 0) return bitLoop(rounds - 1);
  });
}
function bitSend(text) {
  text = (text || "").trim(); var f = Chat.file;
  if ((!text && !f) || Chat.busy) return;
  if (!Sync.session) { toast(T("bit_need_acct"), 3500); return; }
  if (!navigator.onLine) { toast(T("bit_offline")); return; }
  var content = [{ type: "text", text: bitContext() }];
  if (f) content.push({ type: "text", text: "<document name=\"" + f.name.replace(/"/g, "") + "\">\n" + f.text + "\n</document>" });
  content.push({ type: "text", text: text || T("bit_doc_default") });
  Chat.msgs.push({ role: "user", content: content, show: text, fileName: f ? f.name : "" });
  Chat.file = null; Chat.busy = true; chatSave(); drawChat();
  bitLoop(6).catch(function () { bitError(null); }).then(function () { Chat.busy = false; chatSave(); drawChat(); render(); });
}
// --- archivos: PDF (pdf.js), texto y Markdown ---
function readFile(file) {
  if (/\.pdf$/i.test(file.name) || file.type === "application/pdf") {
    return import("https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.min.mjs").then(function (pdfjs) {
      pdfjs.GlobalWorkerOptions.workerSrc = "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs";
      return file.arrayBuffer().then(function (buf) { return pdfjs.getDocument({ data: buf }).promise; }).then(function (doc) {
        var pages = [], n = Math.min(doc.numPages, 80);
        var next = function (i) { if (i > n) return Promise.resolve(pages.join("\n\n")); return doc.getPage(i).then(function (pg) { return pg.getTextContent(); }).then(function (tc) { pages.push("[page " + i + "]\n" + tc.items.map(function (it) { return it.str + (it.hasEOL ? "\n" : " "); }).join("")); return next(i + 1); }); };
        return next(1);
      });
    });
  }
  return file.text();
}
// --- interfaz ---
function chatHTML() {
  var out = [];
  Chat.msgs.forEach(function (m) {
    if (m.role === "user") {
      if (m.cards && m.cards.length) out.push('<div class="bit-cards">' + m.cards.map(function (c) { return '<a class="bit-card" ' + (c.doc ? 'data-action="open-doc" data-id="' + c.doc + '" href="#notas"' : c.pid ? 'data-action="pick-project" data-id="' + c.pid + '" href="#proyectos"' : 'href="' + c.href + '"') + ">" + icon(c.ic) + "<span><b>" + esc(c.t) + "</b>" + esc(c.s) + "</span></a>"; }).join("") + "</div>");
      else if (typeof m.show === "string") out.push('<div class="bm-me"><div class="bm me">' + (m.fileName ? '<div class="bm-file">' + icon("note") + esc(m.fileName) + "</div>" : "") + (m.show ? esc(m.show).replace(/\n/g, "<br>") : "") + '</div><span class="avatar sm" aria-hidden="true">' + avatarInner() + "</span></div>");
    } else {
      var txt = (m.content || []).filter(function (b) { return b.type === "text" && b.text; }).map(function (b) { return b.text; }).join("\n\n");
      if (txt) out.push('<div class="bm ai md' + (m.local ? " sys" : "") + '">' + mdLite(txt) + "</div>");
    }
  });
  if (Chat.busy) out.push('<div class="bm ai typing"><i></i><i></i><i></i></div>');
  else if (Chat.msgs.length && Chat.msgs[Chat.msgs.length - 1].role === "assistant" && !Chat.msgs[Chat.msgs.length - 1].local)
    out.push('<div class="bit-next">' + [["fu_quiz", "check"], ["fu_cards", "boxes"], ["fu_diagram", "workflow"], ["fu_simple", "sparkle"]].map(function (k) {
      return '<button data-action="bit-do" data-t="' + esc(T(k[0] + "_t")) + '">' + icon(k[1]) + esc(T(k[0])) + "</button>"; }).join("") + "</div>");
  return out.join("");
}
function drawChat() {
  var p = $("#bitPanel"); if (!p || !Chat.open) return;
  var log = $("#bitLog", p);
  var hasMsgs = Chat.msgs.some(function (m) { return typeof m.show === "string" || m.role === "assistant"; });
  log.innerHTML = hasMsgs || Chat.busy ? chatHTML() : '<div class="bit-hello">' + botSVG("happy") + "<b>" + T("bit_hi", { n: firstName() ? ", " + esc(firstName()) : "" }) + "</b><p>" + T("bit_intro") + '</p><div class="bit-sugg">' +
    ["bit_s1", "bit_s2", "bit_s3", "bit_s4"].map(function (k) { return '<button data-action="bit-sugg" data-t="' + esc(T(k)) + '">' + esc(T(k)) + "</button>"; }).join("") + "</div></div>";
  log.scrollTop = log.scrollHeight;
  var fc = $("#bitFile", p); fc.classList.toggle("hidden", !Chat.file); if (Chat.file) fc.innerHTML = '<div class="bf-name">' + icon("note") + "<span>" + esc(Chat.file.name) + "</span><button data-action=\"bit-unfile\">" + icon("x") + '</button></div><div class="bf-chips">' +
    [["bit_do_study", "note"], ["bit_do_cards", "boxes"], ["bit_do_tasks", "check"]].map(function (k) { return '<button data-action="bit-do" data-t="' + esc(T(k[0] + "_t")) + '">' + icon(k[1]) + esc(T(k[0])) + "</button>"; }).join("") + "</div>";
  $("#bitSend", p).disabled = Chat.busy;
  var who = $("#bitWho", p); if (who) who.textContent = T("bit_free");
}
function toggleChat(force) {
  Chat.open = force === undefined ? !Chat.open : force;
  var p = $("#bitPanel");
  if (!p) {
    p = document.createElement("div"); p.id = "bitPanel"; p.className = "bitpanel hidden";
    p.innerHTML = '<div class="bit-head">' + '<span class="bit-av">' + botSVG("idle") + '</span><div><b>Bit</b><span id="bitWho" class="bit-who"></span></div><span class="spacer"></span>' +
      '<button class="btn ghost small icon-only" data-action="bit-clear" title="' + T("bit_clear") + '">' + icon("trash") + '</button><button class="btn ghost small icon-only" data-action="bit-close">' + icon("x") + "</button></div>" +
      '<div class="bit-log" id="bitLog"></div><div class="bit-file hidden" id="bitFile"></div>' +
      '<form class="bit-input" id="bitForm"><label class="btn ghost icon-only" title="PDF / .txt / .md">' + icon("clip") + '<input type="file" id="bitAttach" accept=".pdf,.txt,.md,.csv,application/pdf,text/*" hidden></label>' +
      '<textarea id="bitText" rows="1" placeholder="' + T("bit_ph") + '"></textarea><button class="btn primary icon-only" id="bitSend" type="submit">' + icon("arrow") + "</button></form>";
    document.body.appendChild(p);
  }
  p.classList.toggle("hidden", !Chat.open);
  document.body.classList.toggle("bit-open", Chat.open);
  if (Chat.open) { drawChat(); setTimeout(function () { var t = $("#bitText"); if (t && window.innerWidth > 900) t.focus(); }, 50); }
}
document.addEventListener("submit", function (e) { if (e.target.id === "bitForm") { e.preventDefault(); var t = $("#bitText"); var v = t.value; t.value = ""; t.style.height = ""; bitSend(v); } });
document.addEventListener("keydown", function (e) { if (e.target.id === "bitText" && e.key === "Enter" && !e.shiftKey) { e.preventDefault(); $("#bitForm").requestSubmit ? $("#bitForm").requestSubmit() : $("#bitSend").click(); } });
document.addEventListener("input", function (e) { if (e.target.id === "bitText") { e.target.style.height = "auto"; e.target.style.height = Math.min(e.target.scrollHeight, 160) + "px"; } });
document.addEventListener("change", function (e) {
  if (e.target.id !== "bitAttach" || !e.target.files[0]) return;
  var file = e.target.files[0]; e.target.value = "";
  if (file.size > 15 * 1024 * 1024) { toast(T("bit_err_long")); return; }
  toast(T("bit_reading"));
  readFile(file).then(function (txt) { txt = String(txt || "").trim(); if (!txt) { toast(T("bit_no_text"), 3500); return; } var lim = 14000; if (txt.length > lim) toast(T("bit_cut"), 4000); Chat.file = { name: file.name, text: txt.slice(0, lim) }; drawChat(); }).catch(function () { toast(T("bit_no_text"), 3500); });
});
function bitAction(a, el) {
  switch (a) {
    case "bit": toggleChat(); return true;
    case "bit-close": toggleChat(false); return true;
    case "bit-sugg": $("#bitText").value = el.getAttribute("data-t"); $("#bitText").focus(); return true;
    case "bit-unfile": Chat.file = null; drawChat(); return true;
    case "bit-do": $("#bitText").value = el.getAttribute("data-t"); $("#bitForm").requestSubmit ? $("#bitForm").requestSubmit() : $("#bitSend").click(); return true;
    case "bit-clear": if (confirmed(el, T("bit_clear_q"), T("bit_new"), false, "plus")) { Chat.msgs = []; chatSave(); drawChat(); } return true;
    case "ask-bit-note":
      var n = Store.get(Shell.command("library.current")); if (!n) return true;
      toggleChat(true); Chat.file = { name: (n.data.title || T("untitled")) + ".md", text: n.data.body || "" }; drawChat(); return true;
  }
  return false;
}

// ===================== búsqueda global ⌘K =====================
var Cmd = { open: false, q: "", f: "all", sel: 0, items: [] };
var CMD_FILTERS = [["all", "search"], ["tasks", "tasks"], ["files", "folder"], ["projects", "board"], ["calendar", "calendar"]];
function fold(x) { return String(x || "").toLowerCase().normalize ? String(x || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "") : String(x || "").toLowerCase(); }
function hiTitle(txt, q) {
  if (!q) return esc(txt); var f = fold(txt), i = f.indexOf(fold(q)); if (i < 0) return esc(txt);
  return esc(txt.slice(0, i)) + "<mark>" + esc(txt.slice(i, i + q.length)) + "</mark>" + esc(txt.slice(i + q.length));
}
function cmdSource() {
  var out = [];
  var acts = [
    ["act", "plus", T("cmd_new_task"), "tasks", function () { taskForm(null); }],
    ["act", "notebook", T("notebook"), "files", function () { Shell.command("library.newDoc", "notebook"); }],
    ["act", "note", T("new_note"), "files", function () { Shell.command("library.newDoc", "note"); }],
    ["act", "workflow", T("diagrams"), "files", function () { location.hash = "#notas"; setTimeout(function () { Shell.command("library.newChooser"); }, 80); }],
    ["act", "board", T("new_project"), "projects", function () { projectForm(null); }],
    ["act", "calendar", T("new_event"), "calendar", function () { eventForm(null); }],
    ["act", "sparkle", T("cmd_ask_bit"), "all", function () { toggleChat(true); }],
    ["act", "focus", T("nav_focus"), "all", function () { location.hash = "#foco"; }],
    ["act", "settings", T("nav_settings"), "all", function () { location.hash = "#ajustes"; }]
  ];
  acts.forEach(function (a) { out.push({ g: "act", ic: a[1], t: a[2], f: a[3], run: a[4], badge: T("cmd_action") }); });
  tasks().forEach(function (t) { out.push({ g: "tasks", ic: t.data.done ? "check" : "tasks", t: t.data.title, sub: [t.data.subject, t.data.due ? relDay(t.data.due) : ""].filter(Boolean).join(" · "), f: "tasks", done: t.data.done, badge: T("nav_tasks"), run: function () { location.hash = "#tareas"; setTimeout(function () { taskForm(Store.get(t.id)); }, 60); } }); });
  docs().forEach(function (x) { var fp = folderPath(x.data.folder).map(function (f) { return f.data.name; }).join(" / "); out.push({ g: "files", ic: docIcon(x), t: docTitle(x), sub: fp, body: x.data.body || x.data.code || "", f: "files", badge: x.kind === "notebook" ? T("notebook") : x.kind === "diagram" ? T("cmd_diagram") : x.kind === "board" ? T("nav_board") : T("note"), run: function () { Shell.command("library.open", x.id); } }); });
  folders().forEach(function (f) { out.push({ g: "files", ic: "folder", t: f.data.name, sub: folderPath(f.data.parent).map(function (p) { return p.data.name; }).join(" / "), f: "files", badge: T("cmd_folder"), run: function () { Shell.command("library.openFolder", f.id); } }); });
  projects().forEach(function (p) { out.push({ g: "projects", ic: "board", t: p.data.name, sub: p.data.desc || "", f: "projects", badge: T("nav_projects"), run: function () { Shell.command("projects.open", p.id); } }); });
  var today = dkey(); events().filter(function (e) { return e.data.date >= today; }).forEach(function (e) { out.push({ g: "calendar", ic: e.data.type === "meeting" ? "users" : "calendar", t: e.data.title, sub: relDay(e.data.date) + " " + e.data.start, f: "calendar", badge: T("nav_cal"), run: function () { location.hash = "#calendario"; setTimeout(function () { eventForm(Store.get(e.id)); }, 60); } }); });
  return out;
}
function cmdFilter() {
  var q = fold(Cmd.q.trim()), all = cmdSource();
  var list = all.filter(function (x) { return (Cmd.f === "all" || x.f === Cmd.f || (x.g === "act" && x.f === "all" && Cmd.f === "all")) && (!q || fold(x.t).indexOf(q) >= 0 || fold(x.sub).indexOf(q) >= 0 || (x.body && fold(x.body).indexOf(q) >= 0)); });
  if (!q) list = list.filter(function (x) { return x.g === "act" || !x.done; });
  list.sort(function (a, b) { var at = q && fold(a.t).indexOf(q) === 0 ? 0 : 1, bt = q && fold(b.t).indexOf(q) === 0 ? 0 : 1; return at - bt; });
  if (!q) { var acts = list.filter(function (x) { return x.g === "act"; }), rest = list.filter(function (x) { return x.g !== "act"; }).slice(0, 8); list = (Cmd.f === "all" ? acts.slice(0, 6) : acts).concat(rest); }
  return list.slice(0, 40);
}
function cmdDraw() {
  var box = $("#cmdk"); if (!box) return;
  Cmd.items = cmdFilter(); if (Cmd.sel >= Cmd.items.length) Cmd.sel = Math.max(0, Cmd.items.length - 1);
  $(".ck-chips", box).innerHTML = CMD_FILTERS.map(function (f) { return '<button class="ck-chip' + (Cmd.f === f[0] ? " on" : "") + '" data-action="ck-f" data-f="' + f[0] + '">' + icon(f[1]) + T("cmd_f_" + f[0]) + "</button>"; }).join("");
  var q = Cmd.q.trim(), list = $(".ck-list", box), lastG = null;
  if (!Cmd.items.length) {
    list.innerHTML = '<div class="ck-empty"><span class="ck-empty-ic">' + icon("folder") + "</span><b>" + T("cmd_none") + "</b><p>" + T("cmd_none_d") + '</p><div class="row" style="justify-content:center;gap:8px"><button class="btn" data-action="ck-clear">' + T("cmd_clear") + '</button><button class="btn" data-action="ck-newnote">' + icon("plus") + T("new_note") + "</button></div></div>";
    return;
  }
  list.innerHTML = Cmd.items.map(function (x, i) {
    var head = "";
    if (x.g !== lastG) { head = '<div class="ck-g">' + T("cmd_g_" + x.g) + "</div>"; lastG = x.g; }
    return head + '<button class="ck-item' + (i === Cmd.sel ? " on" : "") + (x.done ? " done" : "") + '" data-action="ck-go" data-i="' + i + '">' + icon(x.ic) + '<span class="ck-t">' + hiTitle(x.t || T("untitled"), q) + (x.sub ? '<small>' + hiTitle(x.sub, q) + "</small>" : "") + '</span><span class="ck-badge b-' + x.g + '">' + esc(x.badge) + "</span></button>";
  }).join("");
  var on = $(".ck-item.on", list); if (on) on.scrollIntoView({ block: "nearest" });
}
function cmdOpen(on) {
  Cmd.open = on;
  var box = $("#cmdk");
  if (on && !box) {
    box = document.createElement("div"); box.id = "cmdk"; box.className = "ck-wrap";
    box.innerHTML = '<div class="ck-back" data-action="ck-close"></div><div class="ck" role="dialog" aria-label="' + T("cmd_ph") + '"><div class="ck-in">' + icon("search") + '<input id="ckQ" autocomplete="off" spellcheck="false" placeholder="' + T("cmd_ph") + '"><kbd>' + (/Mac|iPhone|iPad/.test(navigator.platform) ? "⌘" : "Ctrl") + ' K</kbd></div><div class="ck-chips"></div><div class="ck-list"></div>' +
      '<div class="ck-foot"><span><kbd>esc</kbd>' + T("cmd_k_close") + '</span><span class="spacer"></span><span><kbd>↑</kbd><kbd>↓</kbd>' + T("cmd_k_nav") + '</span><span><kbd>↵</kbd>' + T("cmd_k_open") + '</span><span><kbd>tab</kbd>' + T("cmd_k_filter") + "</span></div></div>";
    document.body.appendChild(box);
  }
  if (!box) return;
  box.classList.toggle("hidden", !on);
  if (on) { Cmd.q = ""; Cmd.sel = 0; var inp = $("#ckQ"); inp.value = ""; cmdDraw(); setTimeout(function () { inp.focus(); }, 20); }
}
function cmdRun(i) { var x = Cmd.items[i]; if (!x) return; cmdOpen(false); x.run(); }
document.addEventListener("input", function (e) { if (e.target.id === "ckQ") { Cmd.q = e.target.value; Cmd.sel = 0; cmdDraw(); } });
document.addEventListener("keydown", function (e) {
  var k = e.key, typing = /INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || "") || (document.activeElement && document.activeElement.isContentEditable);
  if ((e.ctrlKey || e.metaKey) && k.toLowerCase() === "k") { if (!$("#app") || $("#app").classList.contains("hidden")) return; e.preventDefault(); cmdOpen(!Cmd.open); return; }
  if (!Cmd.open) { if (k === "/" && !typing && $("#app") && !$("#app").classList.contains("hidden")) { e.preventDefault(); cmdOpen(true); } return; }
  if (k === "Escape") { e.preventDefault(); cmdOpen(false); }
  else if (k === "ArrowDown") { e.preventDefault(); Cmd.sel = Math.min(Cmd.sel + 1, Cmd.items.length - 1); cmdDraw(); }
  else if (k === "ArrowUp") { e.preventDefault(); Cmd.sel = Math.max(Cmd.sel - 1, 0); cmdDraw(); }
  else if (k === "Enter") { e.preventDefault(); cmdRun(Cmd.sel); }
  else if (k === "Tab") { e.preventDefault(); var ix = CMD_FILTERS.map(function (f) { return f[0]; }).indexOf(Cmd.f); Cmd.f = CMD_FILTERS[(ix + (e.shiftKey ? CMD_FILTERS.length - 1 : 1)) % CMD_FILTERS.length][0]; Cmd.sel = 0; cmdDraw(); }
}, true);
function cmdAction(a, el) {
  switch (a) {
    case "cmdk": cmdOpen(true); return true;
    case "side-toggle": sideMini(); return true;
    case "ck-close": cmdOpen(false); return true;
    case "ck-f": Cmd.f = el.getAttribute("data-f"); Cmd.sel = 0; cmdDraw(); $("#ckQ").focus(); return true;
    case "ck-go": cmdRun(+el.getAttribute("data-i")); return true;
    case "ck-clear": Cmd.q = ""; $("#ckQ").value = ""; Cmd.f = "all"; cmdDraw(); $("#ckQ").focus(); return true;
    case "ck-newnote": var title = Cmd.q.trim(); cmdOpen(false); Shell.command("library.newDoc", "note", title ? { title: title } : null); return true;
  }
  return false;
}

document.addEventListener("submit", function (e) { if (e.target.id === "authForm") { e.preventDefault(); doAuth(); } });

document.addEventListener("click", function (e) {
  unlockAudio();
  if (MUSIC.isOpen() && !e.target.closest("#musicPanel") && !e.target.closest('[data-action="music-panel"]')) togglePanel(false);
  var el = e.target.closest("[data-action]"); if (!el) return;
  var a = el.getAttribute("data-action"), id = el.getAttribute("data-id");
  if (a === "aod-exit") { aodExit(); return; }
  if (el.tagName === "SELECT" || (el.tagName === "INPUT" && el.type === "file") || a === "vol") return;
  if (el.tagName === "A" && !el.getAttribute("href")) e.preventDefault();
  var fa = featureActions[a]; if (fa) { fa(el, id, e); return; }
  if (bitAction(a, el) || cmdAction(a, el)) return;
  switch (a) {
    // cuenta
    case "landing-auth": showAuth(el.getAttribute("data-m") || "in"); break;
    case "show-landing": showLanding(); break;
    case "notice-ok":
      LS.setItem("es.notice", "1");
      var sn = $("#storageNotice"); if (sn) { sn.classList.remove("in"); setTimeout(function () { sn.remove(); }, 250); }
      break;
    case "legal": var lk = el.getAttribute("data-k"); openModal("<h2>" + T("legal_" + lk) + '</h2><div class="legal-body">' + T("legal_" + lk + "_b") + '</div><div class="modal-foot"><span class="spacer"></span><button class="btn primary" data-action="close">' + T("close") + "</button></div>"); break;
    case "auth-mode": renderAuth(el.getAttribute("data-m")); break;
    case "oauth":
      if (el.disabled) break;
      var prov = el.getAttribute("data-p"), pst = $(".provider-status", el);
      el.disabled = true;
      if (pst) { pst.hidden = false; pst.textContent = T("auth_connecting"); }
      Sync.oauthStart(prov).catch(function () { el.disabled = false; if (pst) pst.hidden = true; toast(T("auth_err")); });
      break;
    case "pw-toggle": var pi = $("#authPw"); pi.type = pi.type === "password" ? "text" : "password"; el.textContent = T(pi.type === "password" ? "show" : "hide"); break;
    case "forgot":
      var fe = ($("#authEmail").value || "").trim(); if (!fe) { toast(T("need_email")); $("#authEmail").focus(); return; }
      Sync.recover(fe).then(function () { renderAuth("in", { t: T("check_email"), b: T("reset_sent") }); }).catch(function (err) { toast(err.message, 4500); }); break;
    case "guest": LS.setItem("es.guest", "1"); showApp(); break;
    case "show-auth": LS.removeItem("es.guest"); showAuth("in"); break;
    // generales
    case "aod": aodEnter(); break;
    case "fullscreen": toggleFullscreen(); break;
    case "lofi": musicToggle(); break;
    case "music-panel": togglePanel(); break;
    case "m-play": musicToggle(); break;
    case "m-prev": musicStep(-1); break;
    case "m-next": musicStep(1); break;
    case "m-track": MUSIC.pick(+el.getAttribute("data-i")); break;
    case "m-radio": MUSIC.station(+el.getAttribute("data-i")); break;
    case "radio-stop": stopRadio(); break;
    case "sp-connect": SPOTIFY.connect().catch(function (e) { toast(e.message === "not_configured" ? T("sp_not_configured") : T("sp_error"), 4000); }); break;
    case "sp-disconnect": MUSIC.spotifyOff(); break;
    case "sp-toggle": MUSIC.spotifyToggle(); break;
    case "sp-prev": MUSIC.spotifyStep("prev"); break;
    case "sp-next": MUSIC.spotifyStep("next"); break;
    case "rain": Lofi.setRain(!Lofi.rain); musicUI(); break;
    case "tip-x": LS.setItem("es.tip." + el.getAttribute("data-k"), "1"); var tp = el.closest(".tip"); if (tp) tp.remove(); break;
    case "lang": I18N.set(el.getAttribute("data-l")); if (appOn) { setS({ lang: I18N.lang }); Sync.setLang(I18N.lang); chrome(); render(); } else if (!$("#landing").classList.contains("hidden")) renderLanding(); else renderAuth(authMode); break;
    case "prio": pickSeg(el); break;
    case "color": el.parentNode.setAttribute("data-color", el.getAttribute("data-c")); pickSeg(el); break;
    case "icon": $("#hIcon").setAttribute("data-icon", el.getAttribute("data-i")); pickSeg(el); break;
    case "close": closeModal(); break;
  }
});
document.addEventListener("change", function (e) { if (e.target.getAttribute("data-action") === "pick-task") { Timer.st.taskId = e.target.value; Timer.save(); render(); } });
document.addEventListener("input", function (e) { if (e.target.getAttribute("data-action") === "vol") setVol(+e.target.value); });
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

// One-time storage notice (#185). Estudio keeps only what it needs to work (session, settings,
// offline cache) and has no tracking, so there is nothing to consent to: it informs, once.
function storageNotice() {
  if (LS.getItem("es.notice") || $("#storageNotice")) return;
  var n = document.createElement("aside");
  n.id = "storageNotice"; n.className = "storage-notice"; n.setAttribute("role", "region"); n.setAttribute("aria-label", T("notice_t"));
  n.innerHTML = '<span class="sn-ic">' + icon("info") + '</span><div class="sn-txt"><b>' + T("notice_t") + "</b><span>" + T("notice_b") + "</span></div>" +
    '<div class="sn-act"><button type="button" class="btn small ghost" data-action="legal" data-k="cookies">' + T("notice_more") + '</button><button type="button" class="btn small primary" data-action="notice-ok">' + T("notice_ok") + "</button></div>";
  document.body.appendChild(n);
  requestAnimationFrame(function () { n.classList.add("in"); });
}

// ===================== arranque =====================
applyTheme();
try { storageNotice(); } catch (e) { console.warn("notice", e); }
readAuthRedirect().then(function (type) {
  if (Sync.session || LS.getItem("es.guest")) {
    showApp();
    if (type !== "recovery") greet(type === "login" || type === "signup" || type === "magiclink");
    if (type === "recovery") newPasswordForm();
    else if (type === "signup" || type === "magiclink") toast(T("confirmed"), 3500);
  } else if (type) showAuth("in");
  else { showLanding(); try { welcomeOnce(); } catch (e) { console.warn("welcome", e); } }
});

// Hooks for the end-to-end tests and for debugging in the console. Nothing in the app reads them.
window.Sync = Sync;
window.MD = MD;
window.Store = Store;
window.Lofi = Lofi;
