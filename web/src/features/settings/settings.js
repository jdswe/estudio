/* Settings feature: account (photo, username, sign-in method, password, delete), preferences, appearance,
   notifications and data (backup export/import), plus their inputs and actions. */
import { I18N, T } from "../../core/i18n.js";
import { DEFAULTS, S, Store, setS } from "../../core/store.js";
import { Sync } from "../../core/sync.js";
import { TIMER as Timer } from "../../core/timer.js";
import { U } from "../../core/util.js";
import { avatarInner, handle, shrinkPhoto } from "../../shared/ui/avatar.js";
import { BIT } from "../../shared/ui/bit.js";
import { cardHead, pageHead, providerMark } from "../../shared/ui/components.js";
import { $, $$, LS, download } from "../../shared/ui/dom.js";
import { ICONS } from "../../shared/ui/icons.js";
import { Shell } from "../../shared/ui/shell.js";
import { THEME } from "../../shared/ui/theme.js";
import { UI } from "../../shared/ui/ui.js";

const ACCENTS = THEME.ACCENTS;
const BGS = THEME.BGS;
const accentName = THEME.accentName;
const applyBg = THEME.applyBg;
const applyTheme = THEME.applyTheme;
const bgName = THEME.bgName;
const closeModal = UI.closeModal;
const confirmed = UI.confirmed;
const dkey = U.dkey;
const esc = U.esc;
const icon = ICONS.icon;
const openModal = UI.openModal;
const pad = U.pad;
const theme = THEME.theme;
const toast = UI.toast;
const userName = BIT.userName;

const views = {};

// How this session started and every method linked to the account (#173).
function methodMark(p) { return p === "google" || p === "github" ? providerMark(p) : icon("mail"); }

function methodName(p) { return T(p === "google" || p === "github" ? "auth_" + p : "method_email"); }

// Each sign-in method is its own account (#187): say which one this is.
function signInMethods(ses) {
  var cur = ses.method || "email";
  return '<div class="methods"><div class="methods-row"><span class="methods-lbl">' + T("method_current") + '</span><span class="method-chip on">' + methodMark(cur) + esc(methodName(cur)) + "</span></div>" +
    '<p class="methods-note">' + icon("lock") + T("method_note") + "</p></div>";
}

// Settings inputs: preferences (data-set), backup import, push reminders, photo and username.
function bindSettingsEvents() {
  document.addEventListener("change", function (e) {
    var el = e.target;
    if (el.getAttribute("data-action") === "import" && el.files[0]) {
      var rd = new FileReader();
      rd.onload = function () {
        try {
          var data = JSON.parse(rd.result), n = 0;
          Object.keys(data).forEach(function (k) { var x = data[k]; if (x && x.id && x.kind) { var cur = Store.items[x.id]; if (cur && cur.kind === "task" && cur.data.done) { x.data.done = true; x.data.doneAt = cur.data.doneAt; } Store.items[x.id] = x; Store.dirty[x.id] = 1; n++; } });
          Store.save(); Sync.soon(); Shell.render(); toast(T("t_imported", { n: n }));
        } catch (err) { toast(T("t_bad_file")); }
      };
      rd.readAsText(el.files[0]); return;
    }
    var k = el.getAttribute("data-set"); if (!k) return;
    var v = el.type === "checkbox" ? el.checked : el.getAttribute("data-num") ? +el.value : el.type === "number" ? Math.max(1, Math.min(180, parseInt(el.value, 10) || DEFAULTS[k])) : el.value.trim();
    var ch = {}; ch[k] = v; setS(ch);
    if (!Timer.st.running && ["focus", "short", "long"].indexOf(k) >= 0) { Timer.st.left = 0; Timer.save(); }
    if (k === "name") Shell.chrome();
    toast(T("t_saved"), 1200);
  });
  document.addEventListener("change", function (e) {
    if (e.target.id !== "pushToggle") return;
    var box = e.target, want = box.checked;
    box.disabled = true;
    (want ? Sync.push.enable() : Sync.push.disable()).then(function () {
      toast(T(want ? "push_on" : "push_off"));
    }).catch(function (err) {
      box.checked = !want;
      var m = err && err.message;
      toast(T(m === "denied" ? "t_notif_off" : m === "push_service" ? "push_service" : "push_err"), m === "push_service" ? 7000 : undefined);
    }).then(function () { box.disabled = false; });
  });
  // Profile photo and username (#17).
  document.addEventListener("change", function (e) {
    if (e.target.id !== "avatarFile" || !e.target.files[0]) return;
    var file = e.target.files[0]; e.target.value = "";
    if (!/^image\//.test(file.type) || file.size > 15 * 1024 * 1024) { toast(T("photo_err")); return; }
    toast(T("saving"));
    var shot;
    shrinkPhoto(file).then(function (r) { shot = r; return Sync.uploadAvatar(r.blob); }).then(function (path) {
      var ref = path + "#" + Date.now();
      LS.setItem("es.avatar", JSON.stringify({ ref: ref, src: shot.src }));
      setS({ avatar: ref }); Shell.chrome(); Shell.render(); toast(T("photo_saved"));
    }).catch(function (err) { console.warn("avatar", err); toast(T("photo_err")); });
  });
  document.addEventListener("submit", function (e) {
    if (e.target.id !== "unameForm") return;
    e.preventDefault();
    var input = $("#unameIn"), msg = $("#unameMsg"), btn = $("button", e.target);
    var name = input.value.trim().replace(/^@/, "").toLowerCase();
    input.value = name;
    function say(k, bad) { msg.textContent = T(k); msg.classList.toggle("bad", !!bad); }
    if (!/^[a-z0-9_]{3,20}$/.test(name)) { say("username_invalid", true); return; }
    if (name === S().username) { say("username_saved"); return; }
    btn.disabled = true; say("saving");
    Sync.setUsername(name).then(function () { setS({ username: name }); Shell.chrome(); say("username_saved"); })
      .catch(function (err) { say(err.code === "taken" ? "username_taken" : err.code === "invalid" ? "username_reserved" : "username_err", true); })
      .then(function () { btn.disabled = false; });
  });
}

function settingsAll() {
  var s = S(), ses = Sync.session;
  function opt(v, cur, txt) { return '<option value="' + v + '"' + (String(cur) === String(v) ? " selected" : "") + ">" + txt + "</option>"; }
  function hoursOpt(cur) { var o = ""; for (var h = 0; h <= 24; h++) o += opt(h, cur, pad(h) + ":00"); return o; }
  function row(label, desc, ctl, auto) { return '<div class="set-row"><div class="lbl"><b>' + label + "</b>" + (desc ? "<span>" + desc + "</span>" : "") + '</div><div class="ctl' + (auto ? " auto" : "") + '">' + ctl + "</div></div>"; }
  function sw(k, on) { return '<input type="checkbox" class="sw" data-set="' + k + '"' + (on ? " checked" : "") + ">"; }
  function num(k, v) { return '<input type="number" min="1" max="180" inputmode="numeric" data-set="' + k + '" value="' + v + '">'; }
  function segs(items, cur, action, attr) { return '<div class="seg">' + items.map(function (x) { return '<button class="' + (cur === x[0] ? "on" : "") + '" data-action="' + action + '" data-' + attr + '="' + x[0] + '">' + x[1] + "</button>"; }).join("") + "</div>"; }
  var acct = ses
    ? '<div class="acct"><span class="avatar">' + avatarInner() + '</span><div style="flex:1;min-width:0"><b style="display:block">' + esc(userName() || ses.user.email) + '</b><span class="small muted">' + (handle() ? esc(handle()) + " · " : "") + esc(ses.user.email) + " · " + T("synced_note") + "</span></div></div>" +
      signInMethods(ses) +
      '<div class="row wrap" style="margin-top:14px"><button class="btn" data-action="sync-now">' + icon("sync") + T("sync_now") + '</button><button class="btn danger" data-action="logout">' + icon("logout") + T("logout") + "</button></div>" +
      '<div class="danger-zone"><div><b>' + T("del_acct") + "</b><span>" + T("del_acct_d") + '</span></div><button class="btn danger" data-action="delete-account">' + icon("trash") + T("del_acct") + "</button></div>"
    : '<div class="acct"><span class="avatar">' + icon("user") + '</span><div><b style="display:block">' + T("guest_t") + '</b><span class="small muted">' + T("guest_d") + "</span></div></div>" +
      '<button class="btn primary" style="margin-top:14px" data-action="show-auth">' + T("sign_in_btn") + "</button>";
  return '<div class="settings">' + pageHead(T("settings"), T("sub_settings")) +
    '<div class="card set-card">' + cardHead(T("account")) + acct + "</div>" +
    '<div class="card set-card">' + cardHead(T("appearance")) +
    row(T("language"), T("lang_d"), segs(I18N.langs, I18N.lang, "lang", "l"), true) +
    row(T("theme"), T("theme_d"), segs([["system", T("theme_system")], ["light", T("theme_light")], ["dark", T("theme_dark")]], theme(), "theme", "t"), true) +
    '<div class="set-row col"><div class="lbl"><b>' + T("background") + "</b><span>" + T("background_d") + '</span></div><div class="bg-pick">' + BGS.map(function (b) { return '<button class="bg-opt' + (bgName() === b ? " on" : "") + '" data-action="set-bg" data-b="' + b + '"><span class="bg-sw bg-' + b + '"></span><small>' + T("bg_" + b) + "</small></button>"; }).join("") + "</div></div>" +
    row(T("accent"), T("accent_d"), '<div class="acc-pick">' + Object.keys(ACCENTS).map(function (k) { return '<button class="acc' + (accentName() === k ? " on" : "") + '" data-action="set-accent" data-a="' + k + '" style="background:' + ACCENTS[k] + '" title="' + k + '"></button>'; }).join("") + "</div>", true) + "</div>" +

    '<div class="card set-card">' + cardHead(T("profile")) +
    (Sync.session ? row(T("photo"), T("photo_d"), '<div class="prof-photo"><span class="avatar xl">' + avatarInner() + '</span><label class="btn small">' + icon("plus") + T("photo_change") +
      '<input type="file" id="avatarFile" accept="image/png,image/jpeg,image/webp,image/heic" hidden></label>' + (s.avatar ? '<button class="btn ghost small" data-action="avatar-remove">' + T("photo_remove") + "</button>" : "") + "</div>", true) +
      row(T("username"), T("username_d"), '<form class="uname" id="unameForm"><span class="at">@</span><input id="unameIn" maxlength="20" autocomplete="username" autocapitalize="none" spellcheck="false" value="' + esc(s.username || "") + '"><button class="btn small" type="submit">' + T("save") + '</button></form><span class="uname-msg" id="unameMsg" role="status"></span>', true) : "") +
    row(T("s_name"), T("name_d"), '<input data-set="name" maxlength="40" value="' + esc(s.name) + '">') +
    '<div class="set-row col"><div class="lbl"><b>' + T("mode") + "</b><span>" + T("mode_d") + '</span></div><div class="mode-pick">' +
    [["student", "habits", "mode_student", "mode_student_d"], ["engineer", "code", "mode_engineer", "mode_engineer_d"]].map(function (m) { return '<button class="mode-opt' + ((s.mode || "student") === m[0] ? " on" : "") + '" data-action="set-mode" data-m="' + m[0] + '">' + icon(m[1]) + "<b>" + T(m[2]) + "</b><span>" + T(m[3]) + "</span></button>"; }).join("") + "</div></div></div>" +
    '<div class="card set-card">' + cardHead(T("focus_set")) +
    row(T("s_focus"), "", num("focus", s.focus)) + row(T("s_short"), "", num("short", s.short)) + row(T("s_long"), "", num("long", s.long)) +
    row(T("s_every"), "", num("longEvery", s.longEvery)) + row(T("s_goal"), "", num("goal", s.goal)) +
    row(T("s_auto"), "", sw("autoBreak", s.autoBreak), true) + row(T("s_sound"), "", sw("sound", s.sound), true) + "</div>" +
    '<div class="card set-card">' + cardHead(T("calendar")) +
    row(T("day_from"), T("day_range"), '<select data-set="dayFrom" data-num="1">' + hoursOpt(s.dayFrom) + "</select>") +
    row(T("day_to"), "", '<select data-set="dayTo" data-num="1">' + hoursOpt(s.dayTo) + "</select>") + "</div>" +
    '<div class="card set-card">' + cardHead(T("clock_set")) +
    row(T("clock_mode"), T("clock_d"), '<select data-set="aodStyle">' + opt("paisaje", s.aodStyle, T("clock_color")) + opt("negro", s.aodStyle, T("clock_black")) + "</select>") +
    row(T("scene"), "", '<select data-set="scene">' + ["auto", "amanecer", "dia", "atardecer", "noche"].map(function (v) { return opt(v, s.scene, T("scene_" + v)); }).join("") + "</select>") +
    row(T("petals"), "", sw("petals", s.petals), true) + row(T("quotes_on"), "", sw("quotes", s.quotes), true) +
    row(T("fullscreen"), T("fs_d"), '<button class="btn" data-action="fullscreen">' + icon("expand") + T("fullscreen") + "</button>", true) + "</div>" +
    '<div class="card set-card">' + cardHead(T("notif")) + row(T("s_rc"), "", num("remindClass", s.remindClass)) + row(T("s_rt"), "", num("remindTask", s.remindTask)) +
    (Sync.session && Sync.push.supported()
      ? row(T("push_closed"), T("push_closed_d"), '<input type="checkbox" class="sw" id="pushToggle"' + (Sync.push.on() ? " checked" : "") + ">", true)
      : row(T("allow_notif"), T(Sync.session ? "push_na" : "rem_note"), '<button class="btn" data-action="notif">' + icon("bell") + T("allow_notif") + "</button>", true)) + "</div>" +
    '<div class="card set-card">' + cardHead(T("data")) + row(T("data"), T("data_d"), '<div class="row"><button class="btn" data-action="export">' + icon("download") + T("export") + '</button><label class="btn">' + icon("upload") + T("import") + '<input type="file" accept=".json" data-action="import" class="hidden"></label></div>', true) + "</div>" +
    '<p class="small muted" style="text-align:center">Estudio v' + Shell.version + '</p></div>';
}

// Settings laid out like a settings app: grouped menu on the left, one section on the right.
var SET_SECS = [["account", "user", "set_n_account", "set_g_personal"], ["appearance", "eye", "appearance", "set_g_personal"], ["profile", "habits", "profile", "set_g_personal"],
  ["focus", "focus", "focus_set", "set_g_study"], ["calendar", "calendar", "calendar", "set_g_study"], ["clock", "clock", "clock_set", "set_g_study"], ["notif", "bell", "notif", "set_g_study"], ["data", "database", "set_n_data", "set_g_general"]];

var setSec = LS.getItem("es.setsec") || "account";

views.ajustes = function () {
  var tmp = document.createElement("div"); tmp.innerHTML = settingsAll();
  var cards = $$(".set-card", tmp), cur = 0;
  SET_SECS.forEach(function (x, i) { if (x[0] === setSec && x[0] !== "clock" && cards[i]) cur = i; });
  var nav = "", lastG = "";
  SET_SECS.forEach(function (x, i) {
    if (!cards[i] || x[0] === "clock") return;
    if (x[3] !== lastG) { nav += (lastG ? '<div class="sn-sep"></div>' : "") + '<div class="sn-g">' + T(x[3]) + "</div>"; lastG = x[3]; }
    nav += '<button class="sn-item' + (i === cur ? " on" : "") + '" data-action="set-sec" data-s="' + x[0] + '">' + icon(x[1]) + "<span>" + T(x[2]) + "</span></button>";
  });
  var card = cards[cur], head = $(".card-head", card), title = T(SET_SECS[cur][2]);
  if (head) head.parentNode.removeChild(head);
  return '<div class="settings v2">' + pageHead(T("settings"), T("sub_settings")) + '<div class="set-layout"><nav class="set-nav">' + nav + '</nav><section class="set-pane"><div class="sp-head"><h2>' + esc(title) + "</h2><p>" + T("set_d_" + SET_SECS[cur][0]) + "</p></div>" + card.innerHTML + "</section></div>" +
    '<p class="small muted" style="text-align:center;margin-top:18px">Estudio v' + Shell.version + '</p></div>';
};

const actions = {
  "theme": function (el, id, e) {
    LS.setItem("es.theme", el.getAttribute("data-t")); setS({ theme: el.getAttribute("data-t") }); applyTheme(); Shell.render();
  },
  "set-sec": function (el, id, e) {
    setSec = el.getAttribute("data-s"); LS.setItem("es.setsec", setSec); Shell.render();
  },
  "set-mode": function (el, id, e) {
    setS({ mode: el.getAttribute("data-m") }); Shell.chrome(); Shell.render(); toast(T("mode_set", { m: T("mode_" + el.getAttribute("data-m")) }));
  },
  "set-bg": function (el, id, e) {
    LS.setItem("es.bg", el.getAttribute("data-b")); setS({ bg: el.getAttribute("data-b") }); applyBg(); Shell.render();
  },
  "set-accent": function (el, id, e) {
    LS.setItem("es.accent", el.getAttribute("data-a")); setS({ accent: el.getAttribute("data-a") }); applyBg(); Shell.render();
  },
  "avatar-remove": function (el, id, e) {
    el.disabled = true;
    Sync.removeAvatar().then(function () { setS({ avatar: "" }); LS.removeItem("es.avatar"); Shell.chrome(); Shell.render(); toast(T("photo_removed")); })
      .catch(function () { el.disabled = false; toast(T("photo_err")); });
  },
  "sync-now": function (el, id, e) {
    Sync.run().then(function () { toast(T("t_synced")); });
  },
  "notif": function (el, id, e) {
    if ("Notification" in window) Notification.requestPermission().then(function (p) { toast(p === "granted" ? T("t_notif_on") : T("t_notif_off")); }); else toast(T("t_notif_na"));
  },
  "export": function (el, id, e) {
    download("estudio-backup-" + dkey() + ".json", JSON.stringify(Store.items), "application/json");
  },
  "save-pw": function (el, id, e) {
    var np = $("#npw").value; if (np.length < 8) { toast(T("t_cred")); return; }
    Sync.setPassword(np).then(function () { closeModal(); toast(T("pw_changed")); }).catch(function (err) { toast(err.message, 4500); });
  },
  "delete-account": function (el, id, e) {
    openModal('<h2>' + T("del_acct_q") + '</h2><p class="lead">' + T("del_acct_b", { m: "<b>" + esc(methodName((Sync.session && Sync.session.method) || "email")) + "</b>" }) + '</p><label class="f" for="delWord">' + T("del_acct_type", { w: "<b>" + T("del_acct_word") + "</b>" }) + '</label>' +
      '<input id="delWord" autocomplete="off" autocapitalize="characters" spellcheck="false">' +
      '<div class="modal-foot"><button class="btn" data-action="close">' + T("cancel") + '</button><span class="spacer"></span><button class="btn danger-solid" id="delGo" data-action="delete-account-go" disabled>' + icon("trash") + T("del_acct") + "</button></div>");
  },
  "delete-account-go": function (el, id, e) {
    if (($("#delWord").value || "").trim().toUpperCase() !== T("del_acct_word").toUpperCase()) return;
    el.disabled = true; el.textContent = T("del_acct_busy");
    Sync.deleteAccount().then(function () {
      closeModal(); Timer.st = { mode: "focus", running: false, endAt: 0, left: 0, count: 0, taskId: "" };
      Shell.command("auth.show", "in"); toast(T("del_acct_done"), 5000);
    }).catch(function () { el.disabled = false; el.innerHTML = icon("trash") + T("del_acct"); toast(T("del_acct_err"), 5000); });
  },
  "logout": function (el, id, e) {
    if (!confirmed(el, T("t_logout"), T("logout"), false)) return;
    trySignOut();
  },
  "logout-retry": function () { closeModal(); trySignOut(); },
  // The user chose to lose the edits the cloud never received (#238).
  "logout-discard": function () { closeModal(); signOutNow(); },
};

function signOutNow() {
  Sync.signOut(); Store.clear(); LS.removeItem("es.owner");
  Timer.st = { mode: "focus", running: false, endAt: 0, left: 0, count: 0, taskId: "" };
  Shell.command("auth.show", "in");
}

// Never drop edits the cloud has not received without asking: say how many and why, then let the user
// try again or sign out anyway (#238).
function trySignOut() {
  Sync.run().then(function () {
    var n = Object.keys(Store.dirty).length;
    if (!n) { signOutNow(); return; }
    var why = !navigator.onLine || Sync.lastError === "offline" ? T("so_offline") : Sync.lastError ? T("so_reason", { r: Sync.lastError }) : "";
    // Name the items the server keeps rejecting, so the user knows what would be lost (#243).
    var stuck = Object.keys(Sync.rejected || {}).filter(function (k) { return Store.dirty[k] && Store.items[k]; });
    if (stuck.length) why = "";
    var list = stuck.slice(0, 6).map(function (k) {
      var x = Store.items[k], d = x.data || {}, why1 = Sync.rejected[k];
      var reason = why1 === "too_big" || /items_data_size/.test(why1) ? T("so_too_big") : /Storage limit/.test(why1) ? T("so_quota") : why1;
      return "<li><b>" + esc(d.title || d.name || T("untitled")) + "</b> <span class=\"muted\">(" + esc(x.kind) + ")</span> · " + esc(reason) + "</li>";
    }).join("");
    openModal("<h2>" + esc(T("so_title")) + '</h2><p class="lead">' + esc(T("so_body", { n: n })) + "</p>" +
      (why ? '<p class="small muted so-why">' + esc(why) + "</p>" : "") +
      (list ? '<p class="small">' + esc(T("so_stuck")) + '</p><ul class="small so-stuck">' + list + "</ul>" : "") +
      '<div class="modal-foot"><button class="btn" data-action="logout-retry">' + icon("sync") + esc(T("so_retry")) + '</button><span class="spacer"></span>' +
      '<button class="btn danger-solid" data-action="logout-discard">' + icon("logout") + esc(T("so_discard", { n: n })) + "</button></div>");
  });
}

bindSettingsEvents();

const SettingsFeature = { views, actions };

export { SettingsFeature };
