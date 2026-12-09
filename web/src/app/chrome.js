/* The app's frame around the views: header, sidebar (folds to icons with Ctrl B), the student/engineer
   mode switch, nav labels and user card, celebration confetti and the one-time storage notice. */
import { T } from "../core/i18n.js";
import { S } from "../core/store.js";
import { Sync } from "../core/sync.js";
import { U } from "../core/util.js";
import { MUSIC } from "../features/music/music.js";
import { avatarInner, handle } from "../shared/ui/avatar.js";
import { BIT } from "../shared/ui/bit.js";
import { $, $$, LS } from "../shared/ui/dom.js";
import { ICONS } from "../shared/ui/icons.js";

const COLORS = U.COLORS;
const esc = U.esc;
const icon = ICONS.icon;
const musicUI = MUSIC.musicUI;
const userName = BIT.userName;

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

function confetti() {
  for (var i = 0; i < 40; i++) {
    var c = document.createElement("i"); c.className = "confetti";
    c.style.left = Math.random() * 100 + "vw"; c.style.background = COLORS[i % COLORS.length];
    c.style.animationDuration = 1.6 + Math.random() * 1.6 + "s"; c.style.animationDelay = Math.random() * 0.4 + "s";
    document.body.appendChild(c); setTimeout(function (el) { el.remove(); }.bind(null, c), 3800);
  }
}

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

// Ctrl/⌘ B folds the sidebar.
document.addEventListener("keydown", function (e) { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "b" && !/INPUT|TEXTAREA/.test((document.activeElement || {}).tagName || "") && window.innerWidth > 900) { e.preventDefault(); sideMini(); } });

export { NAV, applyMode, chrome, confetti, modeSwitch, sideMini, sideTitles, storageNotice };
