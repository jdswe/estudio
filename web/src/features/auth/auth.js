/* Signed-out screens and signing in: the public landing page, the sign-in/sign-up form, Google and
   GitHub sign-in, password recovery, the redirect back from email links, and Bit's welcome (#86). */
import { I18N, T } from "../../core/i18n.js";
import { setS } from "../../core/store.js";
import { Sync } from "../../core/sync.js";
import { U } from "../../core/util.js";
import { BIT } from "../../shared/ui/bit.js";
import { providerMark } from "../../shared/ui/components.js";
import { $, $$, LS } from "../../shared/ui/dom.js";
import { ICONS } from "../../shared/ui/icons.js";
import { Shell } from "../../shared/ui/shell.js";
import { UI } from "../../shared/ui/ui.js";

const botSVG = BIT.botSVG;
const currentBotState = BIT.currentBotState;
const esc = U.esc;
const firstName = BIT.firstName;
const hm = U.hm;
const icon = ICONS.icon;
const openModal = UI.openModal;
const toast = UI.toast;
const welcomeNow = BIT.welcome;
const welcomeOnce = BIT.welcomeOnce;

var authMode = "in";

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
  authMode = mode = mode || authMode; var up = mode === "up";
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

// The email/password form.
function bindAuthEvents() {
  document.addEventListener("submit", function (e) { if (e.target.id === "authForm") { e.preventDefault(); doAuth(); } });
}

function enterApp() { LS.removeItem("es.guest"); Shell.command("app.show"); greet(true); }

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

// After a redirect back to Estudio: OAuth returns with ?code=, the email link with #access_token=...
// Resolves to the kind of sign-in ("login", "signup", "recovery"...), "error", or null.
function readAuthRedirect() {
  return Sync.oauthCallback().then(function (type) {
    if (type) return type;
    var h = location.hash.slice(1); if (!/access_token=|error_description=/.test(h)) return null;
    var p = {}; h.split("&").forEach(function (kv) { var i = kv.indexOf("="); p[decodeURIComponent(kv.slice(0, i))] = decodeURIComponent((kv.slice(i + 1) || "").replace(/\+/g, " ")); });
    history.replaceState(null, "", location.pathname + "#inicio");
    if (p.error_description) { setTimeout(function () { toast(/access_denied|cancel/i.test(p.error_description) ? T("auth_cancelled") : T("auth_err"), 4500); }, 300); return "error"; }
    return Sync.fromRedirect(p).then(function () { return p.type || "login"; }).catch(function () { return "error"; });
  });
}

function newPasswordForm() {
  openModal("<h2>" + T("new_pw_t") + '</h2><label class="f">' + T("password") + '</label><input id="npw" type="password" minlength="8" autocomplete="new-password">' +
    '<div class="modal-foot"><span class="spacer"></span><button class="btn primary" data-action="save-pw">' + T("save") + "</button></div>");
}

const actions = {
  "auth-mode": function (el, id, e) {
    renderAuth(el.getAttribute("data-m"));
  },
  "oauth": function (el, id, e) {
    if (el.disabled) return;
    var prov = el.getAttribute("data-p"), pst = $(".provider-status", el);
    el.disabled = true;
    if (pst) { pst.hidden = false; pst.textContent = T("auth_connecting"); }
    Sync.oauthStart(prov).catch(function () { el.disabled = false; if (pst) pst.hidden = true; toast(T("auth_err")); });
  },
  "pw-toggle": function (el, id, e) {
    var pi = $("#authPw"); pi.type = pi.type === "password" ? "text" : "password"; el.textContent = T(pi.type === "password" ? "show" : "hide");
  },
  "forgot": function (el, id, e) {
    var fe = ($("#authEmail").value || "").trim(); if (!fe) { toast(T("need_email")); $("#authEmail").focus(); return; }
    Sync.recover(fe).then(function () { renderAuth("in", { t: T("check_email"), b: T("reset_sent") }); }).catch(function (err) { toast(err.message, 4500); });
  },
};

bindAuthEvents();

// The app shell switches screens; these draw the signed-out ones and finish signing in.
const AuthFeature = { actions, renderLanding, renderAuth, stopLandingLive, greet, readAuthRedirect, newPasswordForm, mode: function () { return authMode; } };

export { AuthFeature };
