/* Estudio v5 — app de estudio. Sin dependencias; compatible con Safari de iOS 15.
   Textos en i18n.js (inglés por defecto, español, portugués). */
(function () {
  "use strict";

  // ===================== utilidades =====================
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var LS = window.localStorage;
  var CFG = window.ESTUDIO_CONFIG || {};
  var COLORS = ["#7c6cff", "#f472b6", "#22c55e", "#f59e0b", "#38bdf8", "#ef4444", "#a78bfa", "#14b8a6"];

  // Version shown in Settings, read from the ?v= of this script so it never drifts.
  var APP_VERSION = (((document.querySelector('script[src*="app.js"]') || {}).src || "").match(/[?&]v=([\d.]+)/) || [, "dev"])[1];
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function uid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    var b = new Uint8Array(16); crypto.getRandomValues(b); b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
    var h = Array.prototype.map.call(b, function (x) { return (x + 256).toString(16).slice(1); }).join("");
    return h.slice(0, 8) + "-" + h.slice(8, 12) + "-" + h.slice(12, 16) + "-" + h.slice(16, 20) + "-" + h.slice(20);
  }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function dkey(d) { d = d || new Date(); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function hm(d) { return pad(d.getHours()) + ":" + pad(d.getMinutes()); }
  function parseDay(k) { var p = k.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function addDays(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; }
  function mmss(ms) { var s = Math.max(0, Math.round(ms / 1000)); return pad(Math.floor(s / 60)) + ":" + pad(s % 60); }
  function toMin(t) { var p = (t || "0:0").split(":"); return +p[0] * 60 + +p[1]; }
  function fromMin(m) { m = Math.max(0, Math.min(1439, Math.round(m))); return pad(Math.floor(m / 60)) + ":" + pad(m % 60); }
  function dur(min) { var h = Math.floor(min / 60), m = Math.round(min % 60); return (h ? h + " h" + (m ? " " : "") : "") + (m || !h ? m + " min" : ""); }
  function fmt(d, o) { try { return d.toLocaleDateString(I18N.locale(), o); } catch (e) { return d.toDateString(); } }
  function dayName(d, style) { return fmt(d, { weekday: style || "long" }); }
  function longDate(d) { return fmt(d, { weekday: "long", day: "numeric", month: "long" }); }
  function cap(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }
  function relDay(k) {
    var diff = Math.round((parseDay(k) - parseDay(dkey())) / 864e5);
    if (diff === 0) return T("today"); if (diff === 1) return T("tomorrow"); if (diff === -1) return T("yesterday");
    if (diff > 1 && diff < 7) return cap(dayName(parseDay(k)));
    return fmt(parseDay(k), { day: "numeric", month: "short" });
  }
  function toast(msg, ms) {
    var t = $("#toast"); t.textContent = msg; t.classList.remove("hidden");
    clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.add("hidden"); }, ms || 2600);
  }

  // íconos (geometría estilo Lucide, licencia ISC)
  var ICON = {
    logo: '<path d="M21.42 10.92a1 1 0 0 0-.02-1.84L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.83l8.57 3.91a2 2 0 0 0 1.66 0z"/><path d="M22 10v6"/><path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5"/>',
    home: '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .71-1.53l7-6a2 2 0 0 1 2.58 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    focus: '<line x1="10" x2="14" y1="2" y2="2"/><line x1="12" x2="15" y1="14" y2="11"/><circle cx="12" cy="14" r="8"/>',
    tasks: '<rect width="18" height="18" x="3" y="3" rx="3"/><path d="m9 12 2 2 4-4"/>',
    calendar: '<path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/>',
    habits: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
    settings: '<path d="M20 7h-9"/><path d="M14 17H5"/><circle cx="17" cy="17" r="3"/><circle cx="7" cy="7" r="3"/>',
    clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
    link: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
    left: '<path d="m15 18-6-6 6-6"/>', right: '<path d="m9 18 6-6-6-6"/>',
    pin: '<path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/>',
    flag: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" x2="4" y1="22" y2="15"/>',
    database: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5V19A9 3 0 0 0 21 19V5"/><path d="M3 12A9 3 0 0 0 21 12"/>',
    boxes: '<rect width="8" height="6" x="2" y="3" rx="1"/><rect width="8" height="6" x="14" y="15" rx="1"/><path d="M6 9v3a2 2 0 0 0 2 2h8"/><path d="M14 14l2-2-2-2"/>',
    arrowlr: '<path d="M8 3 4 7l4 4"/><path d="M4 7h16"/><path d="m16 21 4-4-4-4"/><path d="M20 17H4"/>',
    workflow: '<rect width="8" height="8" x="3" y="3" rx="2"/><path d="M7 11v4a2 2 0 0 0 2 2h4"/><rect width="8" height="8" x="13" y="13" rx="2"/>',
    circledot: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="1"/>',
    server: '<rect width="20" height="8" x="2" y="2" rx="2"/><rect width="20" height="8" x="2" y="14" rx="2"/><path d="M6 6h.01"/><path d="M6 18h.01"/>',
    code: '<path d="m16 18 6-6-6-6"/><path d="m8 6-6 6 6 6"/>',
    printer: '<path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect width="12" height="8" x="6" y="14"/>',
    sidebar: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M9 3v18"/>',
    expand: '<path d="M15 3h6v6"/><path d="M9 21H3v-6"/><path d="M21 3l-7 7"/><path d="M3 21l7-7"/>',
    shrink: '<path d="M4 14h6v6"/><path d="M20 10h-6V4"/><path d="M14 10l7-7"/><path d="M3 21l7-7"/>',
    notebook: '<path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5z"/><path d="M8 7h8"/><path d="M8 11h6"/><path d="m14.5 15.5 3-3 1.5 1.5-3 3H14.5z"/>',
    highlighter: '<path d="m9 11-6 6v3h9l3-3"/><path d="m22 12-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4"/>',
    eraser: '<path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21"/><path d="M22 21H7"/><path d="m5 11 9 9"/>',
    undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
    redo: '<path d="m15 14 5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>',
    panelclose: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M9 3v18"/><path d="m16 15-3-3 3-3"/>',
    panelopen: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M9 3v18"/><path d="m14 9 3 3-3 3"/>',
    arrowur: '<path d="M7 17 17 7"/><path d="M7 7h10v10"/>',
    clip: '<path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"/>',
    folder: '<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',
    folderplus: '<path d="M12 10v6"/><path d="M9 13h6"/><path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',
    dots: '<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>',
    columns: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M12 3v18"/>',
    sparkle: '<path d="M9.94 14.06 4 20"/><path d="m12 3 1.9 5.8a2 2 0 0 0 1.3 1.3L21 12l-5.8 1.9a2 2 0 0 0-1.3 1.3L12 21l-1.9-5.8a2 2 0 0 0-1.3-1.3L3 12l5.8-1.9a2 2 0 0 0 1.3-1.3z"/>',
    board: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M8 7v7"/><path d="M12 7v4"/><path d="M16 7v9"/>',
    note: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>',
    pen: '<path d="M12 20h9"/><path d="M16.38 3.62a1 1 0 0 1 3 3L7.37 18.64a2 2 0 0 1-.86.5l-2.87.84a.5.5 0 0 1-.62-.62l.84-2.87a2 2 0 0 1 .5-.86z"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    grid: '<rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    trash: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
    eye: '<path d="M2.06 12.35a1 1 0 0 1 0-.7 10.75 10.75 0 0 1 19.88 0 1 1 0 0 1 0 .7 10.75 10.75 0 0 1-19.88 0"/><circle cx="12" cy="12" r="3"/>',
    volume: '<path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a10 10 0 0 1 0 14"/>',
    music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/>',
    play: '<polygon points="6 3 20 12 6 21 6 3"/>',
    pause: '<rect x="14" y="4" width="4" height="16" rx="1"/><rect x="6" y="4" width="4" height="16" rx="1"/>',
    reset: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
    skip: '<polygon points="5 4 15 12 5 20 5 4"/><line x1="19" x2="19" y1="5" y2="19"/>',
    rain: '<path d="M4 14.9A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.24"/><path d="M16 14v6"/><path d="M8 14v6"/><path d="M12 16v6"/>',
    radio: '<path d="M4.9 19.1C1 15.2 1 8.8 4.9 4.9"/><path d="M7.8 16.2c-2.3-2.3-2.3-6.1 0-8.5"/><circle cx="12" cy="12" r="2"/><path d="M16.2 7.8c2.3 2.3 2.3 6.1 0 8.5"/><path d="M19.1 4.9C23 8.8 23 15.1 19.1 19"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    mail: '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
    lock: '<rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    sync: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/>',
    expand: '<path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M21 8V5a2 2 0 0 0-2-2h-3"/><path d="M3 16v3a2 2 0 0 0 2 2h3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/>',
    bell: '<path d="M10.27 21a2 2 0 0 0 3.46 0"/><path d="M3.26 15.33A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.67C19.41 13.96 18 12.5 18 8A6 6 0 0 0 6 8c0 4.5-1.41 5.96-2.74 7.33"/>',
    target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
    arrow: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
    inbox: '<polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>'
  };
  function icon(n, cls) { return '<svg class="icon ' + (cls || "") + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICON[n] || "") + "</svg>"; }
  $$("[data-icon]").forEach(function (el) { el.innerHTML = icon(el.getAttribute("data-icon")); });

  // ===================== almacenamiento local =====================
  var Store = {
    items: JSON.parse(LS.getItem("es.items") || "{}"),
    dirty: JSON.parse(LS.getItem("es.dirty") || "{}"),
    save: function () { LS.setItem("es.items", JSON.stringify(this.items)); LS.setItem("es.dirty", JSON.stringify(this.dirty)); },
    list: function (kind) { var out = [], it = this.items; Object.keys(it).forEach(function (k) { if (it[k].kind === kind && !it[k].deleted) out.push(it[k]); }); return out; },
    get: function (id) { var x = this.items[id]; return x && !x.deleted ? x : null; },
    put: function (kind, data, id) {
      id = id || uid();
      this.items[id] = { id: id, kind: kind, data: data, deleted: false, updated_at: new Date().toISOString() };
      this.dirty[id] = 1; this.save(); Sync.soon(); return this.items[id];
    },
    patch: function (id, ch) { var x = this.items[id]; if (!x) return; return this.put(x.kind, Object.assign({}, x.data, ch), id); },
    remove: function (id) { var x = this.items[id]; if (!x) return; x.deleted = true; x.updated_at = new Date().toISOString(); this.dirty[id] = 1; this.save(); Sync.soon(); },
    clear: function () { this.items = {}; this.dirty = {}; this.save(); LS.removeItem("es.lastPull"); LS.removeItem("es.timer"); LS.removeItem("es.notified"); }
  };

  var SETTINGS_ID = "00000000-0000-4000-8000-000000000001";
  var DEFAULTS = { focus: 25, short: 5, long: 15, longEvery: 4, autoBreak: true, remindClass: 10, remindTask: 60, name: "", sound: true, goal: 8,
    scene: "auto", petals: true, aodStyle: "paisaje", quotes: true, dayFrom: 7, dayTo: 23 };
  function S() { var x = Store.get(SETTINGS_ID); return Object.assign({}, DEFAULTS, x ? x.data : {}); }
  function setS(ch) { Store.put("setting", Object.assign(S(), ch), SETTINGS_ID); }

  // ===================== tema =====================
  function theme() { return LS.getItem("es.theme") || "system"; }
  var BGS = ["plain", "grid", "dots"], ACCENTS = { violet: "#7c6cff", blue: "#3b82f6", teal: "#14b8a6", green: "#22c55e", orange: "#f97316", pink: "#ec4899" };
  function bgName() { var b = LS.getItem("es.bg"); return BGS.indexOf(b) >= 0 ? b : "dots"; }
  function accentName() { return LS.getItem("es.accent") || "violet"; }
  function applyBg() {
    var h = document.documentElement, b = bgName(); h.setAttribute("data-bg", b); h.setAttribute("data-accent", accentName());
    var L = $("#bgLayer"); if (!L) return;
    if (b === "landscape" && window.Scene) { var ph = Scene.phaseFor(new Date().getHours()); if (L.getAttribute("data-ph") !== ph) { L.setAttribute("data-ph", ph); L.innerHTML = '<div class="bg-scene">' + Scene.art("auto") + "</div>"; } }
    else if (L.getAttribute("data-ph")) { L.removeAttribute("data-ph"); L.innerHTML = "<i></i><i></i><i></i>"; }
  }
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
  function applyTheme() {
    applyBg();
    var t = theme(); if (t === "system") t = window.matchMedia && matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", t);
    var m = $('meta[name="theme-color"]'); if (m) m.setAttribute("content", t === "light" ? "#f7f7f8" : "#09090b");
  }
  if (window.matchMedia) { try { matchMedia("(prefers-color-scheme: light)").addEventListener("change", applyTheme); } catch (e) { } }

  // ===================== cuenta y sincronización (Supabase) =====================
  var HOME_URL = location.origin + location.pathname;
  var Sync = {
    session: JSON.parse(LS.getItem("es.session") || "null"),
    lastPull: LS.getItem("es.lastPull") || "1970-01-01T00:00:00Z",
    busy: false, timer: null,
    setDot: function (st) { var d = $("#syncDot"); if (d) d.className = "sync-dot " + (st || ""); },
    headers: function (auth) { var h = { apikey: CFG.supabaseKey, "Content-Type": "application/json" }; if (auth && this.session) h.Authorization = "Bearer " + this.session.access_token; return h; },
    auth: function (path, body, method) {
      return fetch(CFG.supabaseUrl + "/auth/v1/" + path, { method: method || "POST", headers: this.headers(method === "PUT"), body: JSON.stringify(body) })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.msg || j.error_description || j.message || "Error " + r.status); return j; }); });
    },
    keep: function (j) {
      var meta = (j.user && j.user.user_metadata) || {};
      this.session = { access_token: j.access_token, refresh_token: j.refresh_token, expires_at: Date.now() + (j.expires_in || 3600) * 1000, user: { id: j.user.id, email: j.user.email, name: meta.name || "", metadata: meta } };
      LS.setItem("es.session", JSON.stringify(this.session));
    },
    signUp: function (email, pw, name) {
      var self = this;
      return this.auth("signup?redirect_to=" + encodeURIComponent(HOME_URL), { email: email, password: pw, data: { name: name || "", lang: I18N.lang } })
        .then(function (j) { if (j.access_token) { self.keep(j); return "in"; } return "confirm"; });
    },
    signIn: function (email, pw) { var self = this; return this.auth("token?grant_type=password", { email: email, password: pw }).then(function (j) { self.keep(j); self.setLang(I18N.lang); self.lastPull = "1970-01-01T00:00:00Z"; return self.run(); }); },
    recover: function (email) { return this.auth("recover?redirect_to=" + encodeURIComponent(HOME_URL), { email: email }); },
    setPassword: function (pw) { return this.auth("user", { password: pw }, "PUT"); },
    // Keeps user_metadata.lang in sync so the emails can answer in the user's language.
    setLang: function (lang) {
      if (!this.session) return;
      var meta = Object.assign({}, this.session.user.metadata || {}, { lang: lang });
      this.session.user.metadata = meta; LS.setItem("es.session", JSON.stringify(this.session));
      this.auth("user", { data: meta }, "PUT").catch(function () { });
    },
    fromRedirect: function (p) { // tokens que llegan en el enlace del correo
      var self = this;
      return fetch(CFG.supabaseUrl + "/auth/v1/user", { headers: { apikey: CFG.supabaseKey, Authorization: "Bearer " + p.access_token } })
        .then(function (r) { if (!r.ok) throw new Error("bad link"); return r.json(); })
        .then(function (u) { self.keep({ access_token: p.access_token, refresh_token: p.refresh_token, expires_in: +p.expires_in || 3600, user: u }); self.lastPull = "1970-01-01T00:00:00Z"; });
    },
    signOut: function () {
      if (this.session) fetch(CFG.supabaseUrl + "/auth/v1/logout", { method: "POST", headers: this.headers(true) }).catch(function () { });
      this.session = null; LS.removeItem("es.session"); this.lastPull = "1970-01-01T00:00:00Z"; this.setDot("");
    },
    refresh: function () {
      var self = this;
      if (!this.session) return Promise.reject(new Error("no session"));
      if (this.session.expires_at - Date.now() > 60000) return Promise.resolve();
      return this.auth("token?grant_type=refresh_token", { refresh_token: this.session.refresh_token }).then(function (j) { self.keep(j); })
        .catch(function (e) { if (/invalid|not found|revoked/i.test(e.message)) { self.signOut(); showAuth(); } throw e; });
    },
    // Once per account and device: queue local items the server does not have.
    // Items marked clean against an older backend would otherwise never upload.
    reconcile: function (uidv) {
      var key = "es.reconciled." + uidv;
      if (LS.getItem(key)) return Promise.resolve();
      return fetch(CFG.supabaseUrl + "/rest/v1/items?select=id&limit=100000", { headers: this.headers(true) })
        .then(function (r) { if (!r.ok) return r.text().then(function (t) { throw new Error(t); }); return r.json(); })
        .then(function (rows) {
          var have = {}; rows.forEach(function (r) { have[r.id] = 1; });
          Object.keys(Store.items).forEach(function (id) { if (!have[id]) Store.dirty[id] = 1; });
          Store.save(); LS.setItem(key, "1");
        });
    },
    soon: function () { var self = this; clearTimeout(this.timer); this.timer = setTimeout(function () { self.run(); }, 1500); },
    run: function () {
      var self = this;
      if (!this.session || !CFG.supabaseUrl || this.busy || !navigator.onLine) return Promise.resolve();
      this.busy = true; this.setDot("busy");
      var uidv = this.session.user.id;
      return this.refresh().then(function () { return self.reconcile(uidv); }).then(function () {
        var ids = Object.keys(Store.dirty); if (!ids.length) return;
        var rows = ids.map(function (id) { var x = Store.items[id]; return { id: id, user_id: uidv, kind: x.kind, data: x.data, deleted: !!x.deleted, updated_at: x.updated_at }; });
        var h = self.headers(true); h.Prefer = "resolution=merge-duplicates,return=minimal";
        return fetch(CFG.supabaseUrl + "/rest/v1/items?on_conflict=user_id,id", { method: "POST", headers: h, body: JSON.stringify(rows) })
          .then(function (r) { if (!r.ok) return r.text().then(function (t) { throw new Error(t); }); ids.forEach(function (id) { delete Store.dirty[id]; }); Store.save(); });
      }).then(function () {
        var since = new Date(new Date(self.lastPull).getTime() - 600000).toISOString();
        return fetch(CFG.supabaseUrl + "/rest/v1/items?select=*&updated_at=gt." + encodeURIComponent(since) + "&order=updated_at.asc&limit=5000", { headers: self.headers(true) })
          .then(function (r) { if (!r.ok) return r.text().then(function (t) { throw new Error(t); }); return r.json(); });
      }).then(function (rows) {
        var changed = false, max = self.lastPull;
        rows.forEach(function (r) {
          var l = Store.items[r.id];
          if (!Store.dirty[r.id] && (!l || new Date(r.updated_at) > new Date(l.updated_at))) { Store.items[r.id] = { id: r.id, kind: r.kind, data: r.data, deleted: r.deleted, updated_at: r.updated_at }; changed = true; }
          if (r.updated_at > max) max = r.updated_at;
        });
        self.lastPull = max; LS.setItem("es.lastPull", max); Store.save();
        self.busy = false; self.setDot("ok");
        if (changed && appOn) { syncLang(); chrome(); render(); }
      }).catch(function (e) { self.busy = false; self.setDot(self.session ? "err" : ""); console.warn("sync", e); });
    }
  };

  // ===================== sonido / notificaciones =====================
  var audioCtx = null;
  function unlockAudio() { if (audioCtx) return; try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { } }
  function chime(kind) {
    if (!S().sound || !audioCtx) return;
    (kind === "break" ? [523, 659, 784, 1047] : [784, 659, 523]).forEach(function (f, i) {
      var o = audioCtx.createOscillator(), g = audioCtx.createGain(), t = audioCtx.currentTime + i * 0.18;
      o.type = "sine"; o.frequency.value = f; o.connect(g); g.connect(audioCtx.destination);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
      o.start(t); o.stop(t + 0.55);
    });
  }
  function notify(title, body) {
    if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
    if (!("Notification" in window) || Notification.permission !== "granted") { toast(title + " — " + body, 5000); return; }
    var opts = { body: body, icon: "icons/icon-192.png", badge: "icons/icon-192.png", tag: title };
    if (navigator.serviceWorker && navigator.serviceWorker.ready) navigator.serviceWorker.ready.then(function (r) { r.showNotification(title, opts); }).catch(function () { new Notification(title, opts); });
    else { try { new Notification(title, opts); } catch (e) { toast(title + " — " + body, 5000); } }
  }
  function confetti() {
    for (var i = 0; i < 40; i++) {
      var c = document.createElement("i"); c.className = "confetti";
      c.style.left = Math.random() * 100 + "vw"; c.style.background = COLORS[i % COLORS.length];
      c.style.animationDuration = 1.6 + Math.random() * 1.6 + "s"; c.style.animationDelay = Math.random() * 0.4 + "s";
      document.body.appendChild(c); setTimeout(function (el) { el.remove(); }.bind(null, c), 3800);
    }
  }

  // ===================== mascota "Bit" =====================
  function botSVG(state) {
    return '<svg class="bot ' + (state || "") + '" viewBox="0 0 120 120" aria-hidden="true">' +
      '<defs><linearGradient id="bg1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#c4b5fd"/><stop offset=".55" stop-color="#7c6cff"/><stop offset="1" stop-color="#f0abfc"/></linearGradient></defs>' +
      '<ellipse cx="60" cy="112" rx="28" ry="4" fill="#000" opacity=".25"/><g class="body">' +
      '<line x1="60" y1="22" x2="60" y2="11" stroke="#7c6cff" stroke-width="3" stroke-linecap="round"/>' +
      '<circle class="antenna-tip" cx="60" cy="8" r="5" fill="#f0abfc"/>' +
      '<rect x="16" y="22" width="88" height="72" rx="26" fill="url(#bg1)"/><rect x="26" y="33" width="68" height="48" rx="16" fill="#12101f"/>' +
      '<g class="eyes-normal"><rect class="eye" x="40" y="47" width="10" height="14" rx="5" fill="#ede9fe"/><rect class="eye" x="70" y="47" width="10" height="14" rx="5" fill="#ede9fe"/></g>' +
      '<g class="eyes-happy" fill="none" stroke="#86efac" stroke-width="4" stroke-linecap="round"><path d="M39 57 l6 -7 l6 7"/><path d="M69 57 l6 -7 l6 7"/></g>' +
      '<g class="eyes-focus" stroke="#ede9fe" stroke-width="4" stroke-linecap="round"><line x1="38" y1="54" x2="52" y2="52"/><line x1="68" y1="52" x2="82" y2="54"/></g>' +
      '<g class="eyes-sleep" fill="none" stroke="#8a96ab" stroke-width="3.5" stroke-linecap="round"><path d="M39 52 q6 6 12 0"/><path d="M69 52 q6 6 12 0"/></g>' +
      '<path class="mouth-normal" d="M52 68 q8 5 16 0" fill="none" stroke="#c4b5fd" stroke-width="3" stroke-linecap="round"/><path class="mouth-happy" d="M50 66 q10 10 20 0 z" fill="#f0abfc"/>' +
      '<g class="headset"><path d="M14 58 q0 -46 46 -46 q46 0 46 46" fill="none" stroke="#e4e4e7" stroke-width="4"/><rect x="8" y="50" width="12" height="22" rx="5" fill="#e4e4e7"/><rect x="100" y="50" width="12" height="22" rx="5" fill="#e4e4e7"/></g>' +
      '<rect x="8" y="52" width="8" height="16" rx="4" fill="#5b4fd6"/><rect x="104" y="52" width="8" height="16" rx="4" fill="#5b4fd6"/></g>' +
      '<g class="zzz" fill="#8a96ab" font-size="14" font-weight="700"><text x="96" y="20">z</text><text x="106" y="10">z</text></g></svg>';
  }
  // Short Bit greeting on the first load of a session; tap or any key skips it.
  function welcomeOnce() {
    var seen = false;
    try { seen = !!sessionStorage.getItem("es.welcomed"); sessionStorage.setItem("es.welcomed", "1"); } catch (e) { }
    if (seen) return;
    var reduced = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    var el = document.createElement("div");
    el.className = "welcome";
    el.innerHTML = '<div class="welcome-in">' + botSVG("happy") + '<div class="welcome-name">Estudio</div></div>';
    document.body.appendChild(el);
    var closed = false;
    function close() {
      if (closed) return; closed = true;
      document.removeEventListener("keydown", close);
      el.classList.add("out");
      setTimeout(function () { el.remove(); }, reduced ? 0 : 350);
    }
    el.addEventListener("click", close);
    document.addEventListener("keydown", close);
    setTimeout(close, reduced ? 900 : 1800);
  }
  var botMood = null;
  function currentBotState() {
    if (botMood) return botMood;
    if (Timer.st.running && Timer.st.mode === "focus") return "focus";
    var h = new Date().getHours(); return h >= 23 || h < 6 ? "sleep" : "";
  }
  function celebrate() { botMood = "happy"; refreshBots(); clearTimeout(celebrate._t); celebrate._t = setTimeout(function () { botMood = null; refreshBots(); }, 2600); }
  function refreshBots() { var st = currentBotState(); $$(".bot").forEach(function (b) { b.setAttribute("class", "bot " + st); }); }
  function greeting() { var h = new Date().getHours(); return T(h < 12 ? "bit_gm" : h < 19 ? "bit_ga" : "bit_ge"); }
  function userName() { return S().name || (Sync.session && Sync.session.user.name) || ""; }
  function firstName() { return (userName() || "").trim().split(/\s+/)[0] || ""; }
  function botLine() {
    var h = new Date().getHours(), name = firstName() ? ", " + firstName() : "";
    var late = tasksLate().length, today = tasksToday().length, nx = nextItem();
    if (Timer.st.running && Timer.st.mode === "focus") return T("bit_focus");
    if (h >= 23 || h < 6) return T("bit_late_night", { name: esc(name) });
    if (late) return T("bit_overdue", { name: esc(name), n: late });
    if (nx && !nx.now && nx.inMin <= 60) return T("bit_class_soon", { c: "<b>" + esc(nx.title) + "</b>", n: nx.inMin });
    if (today) return T("bit_due_today", { n: today });
    var p = pomosToday();
    if (p >= S().goal) return T("bit_goal", { n: p });
    return greeting() + esc(name) + "! " + (p ? T("bit_count", { n: p }) : T("bit_go"));
  }
  function quote(offset) {
    var q = I18N.quotes(), i = Math.floor(Date.now() / 600000) + (offset || 0); // cambia cada 10 min
    return q[((i % q.length) + q.length) % q.length];
  }

  // ===================== consultas =====================
  function tasks() { return Store.list("task"); }
  function taskDueMs(t) { return t.data.due ? parseDay(t.data.due).getTime() + toMin(t.data.time || "23:59") * 60000 : Infinity; }
  function tasksOpen() { return tasks().filter(function (t) { return !t.data.done; }).sort(function (a, b) { return taskDueMs(a) - taskDueMs(b) || (b.data.prio || 1) - (a.data.prio || 1); }); }
  function tasksLate() { var n = Date.now(); return tasksOpen().filter(function (t) { return taskDueMs(t) < n; }); }
  function tasksToday() { var k = dkey(), n = Date.now(); return tasksOpen().filter(function (t) { return t.data.due === k && taskDueMs(t) >= n; }); }
  function weekStart(k) { var d = parseDay(k); return addDays(d, -((d.getDay() + 6) % 7)); }
  function tasksThisWeek() { var a = dkey(weekStart(dkey())), b = dkey(addDays(weekStart(dkey()), 6)); return tasksOpen().filter(function (t) { return t.data.due && t.data.due >= a && t.data.due <= b; }); }
  function classes() { return Store.list("class").sort(function (a, b) { return a.data.day - b.data.day || toMin(a.data.start) - toMin(b.data.start); }); }
  function events() { return Store.list("event"); }
  function dayBlocks(k) { // clases semanales + bloques fijados
    var wd = parseDay(k).getDay(), out = [];
    classes().forEach(function (c) { if (c.data.day === wd) out.push({ id: c.id, kind: "class", title: c.data.name, sub: c.data.room || "", s: toMin(c.data.start), e: toMin(c.data.end), color: c.data.color || COLORS[0] }); });
    events().forEach(function (ev) { if (ev.data.date === k) out.push({ id: ev.id, kind: "event", type: ev.data.type || "study", title: ev.data.title, sub: ev.data.notes || "", s: toMin(ev.data.start), e: toMin(ev.data.end), color: ev.data.color || COLORS[1] }); });
    return out.sort(function (a, b) { return a.s - b.s || b.e - a.e; });
  }
  function nextItem() {
    var now = new Date(), nowMin = now.getHours() * 60 + now.getMinutes(), best = null;
    for (var i = 0; i < 8 && !best; i++) {
      var k = dkey(addDays(now, i));
      dayBlocks(k).forEach(function (b) {
        var isNow = i === 0 && b.s <= nowMin && b.e > nowMin;
        if (i === 0 && b.e <= nowMin) return;
        var inMin = i * 1440 + b.s - nowMin;
        if (!best || inMin < best.inMin) best = { title: b.title, inMin: inMin, now: isNow, start: fromMin(b.s), end: fromMin(b.e), day: k, id: b.id, sub: b.sub };
      });
    }
    return best;
  }
  function freeSlots(k) {
    var s = S(), from = s.dayFrom * 60, to = s.dayTo * 60, busy = dayBlocks(k), out = [], cur = from;
    if (k < dkey()) return [];
    if (k === dkey()) { var n = new Date(); cur = Math.max(cur, Math.ceil((n.getHours() * 60 + n.getMinutes()) / 15) * 15); }
    busy.forEach(function (b) { if (b.s > cur) out.push([cur, Math.min(b.s, to)]); cur = Math.max(cur, b.e); });
    if (cur < to) out.push([cur, to]);
    return out.filter(function (x) { return x[1] - x[0] >= 30; });
  }
  function sessions() { return Store.list("session"); }
  function pomosOn(k) { return sessions().filter(function (s) { return s.data.day === k && s.data.mode === "focus"; }).length; }
  function pomosToday() { return pomosOn(dkey()); }
  function minutesOn(k) { return sessions().reduce(function (a, s) { return a + (s.data.day === k && s.data.mode === "focus" ? s.data.minutes : 0); }, 0); }
  function habits() { return Store.list("habit").sort(function (a, b) { return (a.data.order || 0) - (b.data.order || 0); }); }
  function streak(h) { var log = h.data.log || {}, d = new Date(), n = 0; if (!log[dkey(d)]) d = addDays(d, -1); while (log[dkey(d)]) { n++; d = addDays(d, -1); } return n; }
  function studyStreak() { var d = new Date(), n = 0; if (!pomosOn(dkey(d))) d = addDays(d, -1); while (pomosOn(dkey(d))) { n++; d = addDays(d, -1); } return n; }

  // ===================== pomodoro =====================
  var Timer = {
    st: JSON.parse(LS.getItem("es.timer") || "null") || { mode: "focus", running: false, endAt: 0, left: 0, count: 0, taskId: "" },
    save: function () { LS.setItem("es.timer", JSON.stringify(this.st)); },
    dur: function (m) { var s = S(); return (m === "focus" ? s.focus : m === "short" ? s.short : s.long) * 60000; },
    remaining: function () { return this.st.running ? this.st.endAt - Date.now() : (this.st.left || this.dur(this.st.mode)); },
    start: function () { unlockAudio(); this.st.endAt = Date.now() + this.remaining(); this.st.running = true; this.save(); askNotify(); render(); refreshBots(); },
    pause: function () { this.st.left = this.remaining(); this.st.running = false; this.save(); render(); refreshBots(); },
    reset: function () { this.st.running = false; this.st.left = 0; this.save(); render(); refreshBots(); },
    setMode: function (m) { this.st.mode = m; this.st.running = false; this.st.left = 0; this.save(); render(); refreshBots(); },
    skip: function () { this.finish(true); },
    finish: function (skipped) {
      var m = this.st.mode, s = S();
      if (m === "focus" && !skipped) {
        var t = this.st.taskId ? Store.get(this.st.taskId) : null;
        Store.put("session", { day: dkey(), at: new Date().toISOString(), minutes: s.focus, mode: "focus", taskId: this.st.taskId || "", subject: t ? t.data.subject || "" : "" });
        this.st.count = (this.st.count || 0) + 1;
        chime("break"); notify(T("pomo_done"), T("pomo_done_b", { n: pomosToday() }));
        celebrate(); if (pomosToday() === s.goal) confetti();
      } else if (!skipped) { chime("focus"); notify(T("break_done"), T("break_done_b")); }
      var next = m === "focus" ? (this.st.count % s.longEvery === 0 ? "long" : "short") : "focus";
      this.st.mode = next; this.st.left = 0;
      this.st.running = !!(s.autoBreak && !skipped && next !== "focus");
      if (this.st.running) this.st.endAt = Date.now() + this.dur(next);
      this.save(); render(); refreshBots();
    },
    tick: function () { if (this.st.running && this.remaining() <= 0) this.finish(false); }
  };
  function askNotify() { if ("Notification" in window && Notification.permission === "default") { try { Notification.requestPermission(); } catch (e) { } } }

  // ===================== recordatorios =====================
  var notified = JSON.parse(LS.getItem("es.notified") || "{}");
  function checkReminders() {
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
  function gcalLink(t) {
    var st = t.data.time || "08:00", ymd = t.data.due.replace(/-/g, ""), sMin = toMin(st), eMin = Math.min(sMin + 30, 1439);
    return "https://calendar.google.com/calendar/render?action=TEMPLATE&text=" + encodeURIComponent(t.data.title) +
      "&dates=" + ymd + "T" + st.replace(":", "") + "00/" + ymd + "T" + fromMin(eMin).replace(":", "") + "00&details=" + encodeURIComponent((t.data.subject ? t.data.subject + "\n" : "") + (t.data.url || t.data.notes || ""));
  }
  function exportICS() {
    var L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Estudio//EN"], today = new Date(), byday = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];
    function clean(s) { return String(s || "").replace(/[,;\n]/g, " "); }
    classes().forEach(function (c) {
      var ymd = dkey(addDays(today, (c.data.day - today.getDay() + 7) % 7)).replace(/-/g, "");
      L.push("BEGIN:VEVENT", "UID:" + c.id + "@estudio", "DTSTAMP:" + ymd + "T000000", "DTSTART:" + ymd + "T" + c.data.start.replace(":", "") + "00", "DTEND:" + ymd + "T" + c.data.end.replace(":", "") + "00",
        "RRULE:FREQ=WEEKLY;BYDAY=" + byday[c.data.day], "SUMMARY:" + clean(c.data.name), c.data.room ? "LOCATION:" + clean(c.data.room) : "", "BEGIN:VALARM", "TRIGGER:-PT" + S().remindClass + "M", "ACTION:DISPLAY", "DESCRIPTION:Class", "END:VALARM", "END:VEVENT");
    });
    events().forEach(function (ev) {
      var ymd = ev.data.date.replace(/-/g, "");
      L.push("BEGIN:VEVENT", "UID:" + ev.id + "@estudio", "DTSTAMP:" + ymd + "T000000", "DTSTART:" + ymd + "T" + ev.data.start.replace(":", "") + "00", "DTEND:" + ymd + "T" + ev.data.end.replace(":", "") + "00", "SUMMARY:" + clean(ev.data.title), "END:VEVENT");
    });
    tasksOpen().forEach(function (t) {
      if (!t.data.due) return; var ymd = t.data.due.replace(/-/g, ""), st = t.data.time || "08:00";
      L.push("BEGIN:VEVENT", "UID:" + t.id + "@estudio", "DTSTAMP:" + ymd + "T000000", "DTSTART:" + ymd + "T" + st.replace(":", "") + "00", "DTEND:" + ymd + "T" + fromMin(Math.min(toMin(st) + 15, 1439)).replace(":", "") + "00",
        "SUMMARY:" + clean(t.data.title), "BEGIN:VALARM", "TRIGGER:-PT" + S().remindTask + "M", "ACTION:DISPLAY", "DESCRIPTION:Due", "END:VALARM", "END:VEVENT");
    });
    L.push("END:VCALENDAR");
    download("estudio.ics", L.filter(Boolean).join("\r\n"), "text/calendar");
  }
  function download(name, text, type) {
    var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: type })); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  // ===================== pantalla de inicio de sesión =====================
  var authMode = "in", appOn = false;
  function showAuth(mode) {
    appOn = false; $("#app").classList.add("hidden"); $("#auth").classList.remove("hidden"); renderAuth(mode || authMode);
  }
  function showApp() {
    $("#auth").classList.add("hidden"); $("#auth").innerHTML = ""; $("#app").classList.remove("hidden"); appOn = true;
    syncLang(); chrome(); render(); Sync.run();
  }
  function renderAuth(mode, notice) {
    authMode = mode; var up = mode === "up";
    var feats = [["focus", "feat_1"], ["calendar", "feat_2"], ["tasks", "feat_3"]].map(function (f) { return "<div>" + icon(f[0]) + T(f[1]) + "</div>"; }).join("");
    var langs = '<div class="seg">' + I18N.langs.map(function (l) { return '<button type="button" class="' + (I18N.lang === l[0] ? "on" : "") + '" data-action="lang" data-l="' + l[0] + '">' + l[1] + "</button>"; }).join("") + "</div>";
    var body = notice ? '<div class="logo" style="width:44px;height:44px;border-radius:12px;margin-bottom:18px">' + icon("mail") + "</div><h1>" + notice.t + '</h1><p class="lead">' + notice.b + '</p><button type="button" class="btn primary lg block" data-action="auth-mode" data-m="in">' + T("back_login") + "</button>"
      : "<h1>" + T(up ? "auth_up_t" : "auth_in_t") + '</h1><p class="lead">' + T(up ? "auth_up_s" : "auth_in_s") + "</p>" +
      '<div class="seg"><button type="button" class="' + (up ? "" : "on") + '" data-action="auth-mode" data-m="in">' + T("login") + '</button><button type="button" class="' + (up ? "on" : "") + '" data-action="auth-mode" data-m="up">' + T("signup") + "</button></div>" +
      (up ? '<label class="f" for="authName">' + T("your_name") + '</label><div class="input-ic">' + icon("user") + '<input id="authName" autocomplete="name" maxlength="40"></div>' : "") +
      '<label class="f" for="authEmail">' + T("email") + '</label><div class="input-ic">' + icon("mail") + '<input id="authEmail" type="email" autocomplete="email" inputmode="email" placeholder="' + T("email_ph") + '"></div>' +
      '<label class="f" for="authPw">' + T("password") + '</label><div class="pw-wrap input-ic">' + icon("lock") + '<input id="authPw" type="password" minlength="8" autocomplete="' + (up ? "new-password" : "current-password") + '"><button type="button" data-action="pw-toggle">' + T("show") + "</button></div>" +
      (up ? "" : '<div class="auth-links"><span></span><button type="button" class="linkbtn" data-action="forgot">' + T("forgot") + "</button></div>") +
      '<button type="submit" class="btn primary lg block" id="authSubmit" style="margin-top:20px">' + T(up ? "signup" : "login") + icon("arrow") + "</button>" +
      '<div class="divider">' + T("or") + '</div><button type="button" class="btn block" data-action="guest">' + T("offline") + '</button><p class="auth-foot">' + T("offline_note") + "</p>";
    $("#auth").innerHTML =
      '<section class="auth-art"><div class="brand"><span class="logo">' + icon("logo") + "</span>Estudio</div>" +
      "<div><h2>" + T("brand_head") + "</h2><p>" + T("brand_tag") + '</p><div class="feats">' + feats + "</div></div>" +
      '<div class="auth-preview">' + botSVG("happy") + '<div><div class="t" id="authClock">' + hm(new Date()) + '</div><div class="small" style="opacity:.7">' + T("auth_prev") + "</div></div></div></section>" +
      '<section class="auth-side"><div class="auth-top">' + langs + '</div><form class="auth-form" id="authForm" novalidate><div class="auth-mbrand"><span class="logo">' + icon("logo") + "</span>Estudio</div>" + body + "</form></section>";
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
  function enterApp() { LS.removeItem("es.guest"); showApp(); }
  function readAuthRedirect() { // el enlace del correo vuelve con #access_token=...
    var h = location.hash.slice(1); if (!/access_token=|error_description=/.test(h)) return Promise.resolve(null);
    var p = {}; h.split("&").forEach(function (kv) { var i = kv.indexOf("="); p[decodeURIComponent(kv.slice(0, i))] = decodeURIComponent((kv.slice(i + 1) || "").replace(/\+/g, " ")); });
    history.replaceState(null, "", location.pathname + "#inicio");
    if (p.error_description) { setTimeout(function () { toast(p.error_description, 5000); }, 300); return Promise.resolve(null); }
    return Sync.fromRedirect(p).then(function () { return p.type || "login"; }).catch(function () { return null; });
  }
  function newPasswordForm() {
    openModal("<h2>" + T("new_pw_t") + '</h2><label class="f">' + T("password") + '</label><input id="npw" type="password" minlength="8" autocomplete="new-password">' +
      '<div class="modal-foot"><span class="spacer"></span><button class="btn primary" data-action="save-pw">' + T("save") + "</button></div>");
  }

  // ===================== vistas =====================
  var route = "inicio", taskFilter = "semanas";
  var calView = LS.getItem("es.calView") || (window.innerWidth < 700 ? "3" : "7"), calAnchor = dkey(), calScrolled = false;
  var views = {};
  function pageHead(title, sub, actions) {
    return '<div class="page-head"><div><h1>' + title + "</h1>" + (sub ? "<p>" + sub + "</p>" : "") + "</div>" + (actions ? '<div class="actions">' + actions + "</div>" : "") + "</div>";
  }
  function cardHead(title, extra) { return '<div class="card-head"><h3>' + title + '</h3><span class="spacer"></span>' + (extra || "") + "</div>"; }
  // Empty state: icon in a soft badge, a line of text and an optional button [href, label].
  // Inline tip with an icon; onboarding tips can be dismissed and stay dismissed.
  function tip(ic, txt, key) {
    if (key && LS.getItem("es.tip." + key)) return "";
    return '<div class="tip">' + icon(ic) + "<span>" + txt + "</span>" + (key ? '<button data-action="tip-x" data-k="' + key + '" aria-label="' + T("close") + '">' + icon("x") + "</button>" : "") + "</div>";
  }
  function emptyBox(ic, txt, cta) { return '<div class="empty"><span class="empty-ic">' + icon(ic) + '</span><p>' + txt + "</p>" + (cta ? '<a class="btn small" href="' + cta[0] + '">' + icon("plus") + cta[1] + "</a>" : "") + "</div>"; }

  views.inicio = function () {
    var now = new Date(), s = S(), p = pomosToday(), hb = habits(), wk = tasksThisWeek(), late = tasksLate().length;
    var weekMin = 0; for (var i = 0; i < 7; i++) weekMin += minutesOn(dkey(addDays(weekStart(dkey()), i)));
    var name = firstName();
    var head = pageHead(esc(greeting() + (name ? ", " + name : "")),
      esc(cap(longDate(now))) + (s.quotes ? '<span class="quote"> · “' + esc(quote()) + "”</span>" : ""),
      '<button class="btn primary" data-action="new-task">' + icon("plus") + T("tile_task") + "</button>");
    // Hero: a gauge with the day's progress, four stat tiles and a card to ask Bit.
    var kd = dkey(), dueToday = tasks().filter(function (t) { return t.data.due === kd; }), doneToday = dueToday.filter(function (t) { return t.data.done; }).length;
    var hDone = hb.filter(function (h) { return (h.data.log || {})[kd]; }).length, parts = [Math.min(1, p / Math.max(1, s.goal))];
    if (dueToday.length) parts.push(doneToday / dueToday.length);
    if (hb.length) parts.push(hDone / hb.length);
    var score = Math.round(parts.reduce(function (x, y) { return x + y; }, 0) / parts.length * 100);
    var mood = score >= 80 ? "hero_great" : score >= 45 ? "hero_good" : score > 0 ? "hero_going" : "hero_start";
    var R = 80, L = Math.PI * R, off = L * (1 - score / 100);
    var gauge = '<svg class="gauge" viewBox="0 0 200 112" aria-hidden="true"><path d="M20 100 A80 80 0 0 1 180 100" class="g-track"/><path d="M20 100 A80 80 0 0 1 180 100" class="g-val" style="stroke-dasharray:' + L.toFixed(1) + ";stroke-dashoffset:" + off.toFixed(1) + '"/></svg>';
    function tile(href, ic, label, val, foot, warn) { return '<a class="tile" href="' + href + '"><span class="tile-top"><span class="tile-ic">' + icon(ic) + '</span><span class="tile-go">' + icon("arrowur") + '</span></span><b>' + val + '</b><span class="tile-l">' + label + '</span>' + (foot ? '<span class="tile-f' + (warn ? " warn" : "") + '">' + foot + "</span>" : "") + "</a>"; }
    var kpis = '<div class="hero">' +
      '<a class="hero-main" href="#foco"><div class="hm-top"><span>' + T("hero_today") + '</span><span class="chip">' + esc(cap(fmt(now, { weekday: "long" }))) + "</span></div>" +
      '<div class="hm-gauge">' + gauge + '<div class="hm-val"><small>' + T(mood) + "</small><b>" + score + "<i>%</i></b></div></div>" +
      '<div class="hm-legend"><span><i style="background:var(--accent)"></i>' + T("hero_pomos", { a: p, b: s.goal }) + "</span>" + (dueToday.length ? "<span><i style=\"background:#2e90fa\"></i>" + T("hero_tasks", { a: doneToday, b: dueToday.length }) + "</span>" : "") + (hb.length ? '<span><i style="background:#17b26a"></i>' + T("hero_habits", { a: hDone, b: hb.length }) + "</span>" : "") + "</div></a>" +
      '<div class="tiles">' +
      tile("#foco", "target", T("kpi_focus"), p + "<small>/" + s.goal + "</small>", "") +
      tile("#foco", "clock", T("kpi_min"), minutesOn(dkey()), T("week_total", { t: dur(weekMin) })) +
      tile("#habitos", "habits", T("kpi_streak"), studyStreak(), T("streak_d")) +
      tile("#tareas", "flag", T("kpi_week"), wk.length, late ? T("overdue_x", { n: late }) : T("all_clear"), late) + "</div>" +
      '<div class="mentor"><span class="mentor-bot">' + botSVG(currentBotState()) + '</span><div class="mentor-t"><b>' + T("hero_ask") + "</b><span>" + T("hero_ask_d") + '</span></div><button class="btn mentor-btn" data-action="bit">' + T("hero_ask_btn") + "</button></div>" +
      "</div>";
    var k = dkey(), nowMin = now.getHours() * 60 + now.getMinutes(), rows = [];
    dayBlocks(k).forEach(function (b) { rows.push({ s: b.s, html: '<div class="sched-row' + (b.e <= nowMin ? " past" : b.s <= nowMin ? " now" : "") + '" data-action="' + (b.kind === "class" ? "edit-class" : "edit-event") + '" data-id="' + b.id + '" style="--c:' + b.color + '"><span class="tm">' + fromMin(b.s) + " – " + fromMin(b.e) + '</span><span class="ln"></span><div class="bd"><b>' + esc(b.title) + "</b>" + (b.sub ? "<span>" + esc(b.sub) + "</span>" : "") + "</div></div>" }); });
    freeSlots(k).forEach(function (f) { rows.push({ s: f[0], html: '<div class="sched-row free" data-action="new-event" data-k="' + k + '" data-s="' + fromMin(f[0]) + '" data-e="' + fromMin(Math.min(f[0] + 60, f[1])) + '"><span class="tm">' + fromMin(f[0]) + " – " + fromMin(f[1]) + '</span><span class="ln"></span><div class="bd"><b>' + T("free_time") + " · " + dur(f[1] - f[0]) + "</b></div></div>" }); });
    tasksOpen().forEach(function (t) { if (t.data.due === k) rows.push({ s: toMin(t.data.time || "23:59"), html: '<div class="sched-row" data-action="edit-task" data-id="' + t.id + '" style="--c:var(--bad)"><span class="tm">' + (t.data.time || "23:59") + '</span><span class="ln"></span><div class="bd"><b>' + esc(t.data.title) + "</b><span>" + T("due_label") + (t.data.subject ? " · " + esc(t.data.subject) : "") + "</span></div></div>" }); });
    rows.sort(function (a, b) { return a.s - b.s; });
    var sched = '<div class="card">' + cardHead(T("schedule_today"), '<a class="btn ghost small" href="#calendario">' + T("calendar") + icon("right") + "</a>") +
      (rows.length ? '<div class="sched">' + rows.map(function (r) { return r.html; }).join("") + "</div>" : emptyBox("calendar", T("sched_empty"))) + "</div>";
    var open = tasksOpen().slice(0, 6);
    var upcoming = '<div class="card">' + cardHead(T("upcoming"), '<a class="btn ghost small" href="#tareas">' + T("see_all") + icon("right") + "</a>") +
      (open.length ? '<div class="list">' + open.map(taskRow).join("") + "</div>" : emptyBox("inbox", T("nothing_pending"))) + "</div>";
    var st = Timer.st;
    var focus = '<div class="card">' + cardHead(T("tile_pomo"), '<a class="btn ghost small" href="#foco">' + T("open_focus") + icon("right") + "</a>") +
      '<div class="focus-mini"><div style="flex:1"><div class="t" id="homeTimer">' + mmss(Timer.remaining()) + '</div><div class="m">' + T(st.mode === "focus" ? "focus" : st.mode === "short" ? "short_break" : "long_break") + "</div></div>" +
      (st.running ? '<button class="btn" data-action="pause">' + icon("pause") + T("pause") + "</button>" : '<button class="btn primary" data-action="start">' + icon("play") + T("start") + "</button>") + "</div></div>";
    var bit = '<div class="card">' + cardHead(T("assistant"), '<button class="btn ghost small" data-action="bit">' + icon("sparkle") + T("bit_talk") + "</button>") + '<div class="assistant" data-action="bit" style="cursor:pointer">' + botSVG(currentBotState()) + '<div class="msg">' + botLine() + "</div></div></div>";
    var hdone = hb.filter(function (h) { return (h.data.log || {})[k]; }).length;
    var hab = '<div class="card">' + cardHead(T("habits_today"), '<span class="chip">' + hdone + "/" + hb.length + "</span>") +
      (hb.length ? hb.map(function (h) {
        var on = (h.data.log || {})[k];
        return '<div class="hab-row"><button class="check ' + (on ? "on" : "") + '" data-action="habit-day" data-id="' + h.id + '" data-k="' + k + '">' + icon("check") + '</button><span class="nm">' + esc(h.data.icon || "") + " " + esc(h.data.name) + '</span><span class="small muted">' + streak(h) + "d</span></div>";
      }).join("") : emptyBox("habits", T("habits_empty"), ["#habitos", T("new_habit")])) + "</div>";
    return head + kpis + '<div class="dash"><div class="stack">' + sched + upcoming + '</div><div class="stack">' + focus + hab + activity() + "</div></div>";
  };
  function activity() {
    var k = dkey(), ev = [];
    sessions().forEach(function (x) { if (x.data.day === k && x.data.mode === "focus") ev.push({ at: x.data.at, ic: "focus", msg: T("act_pomo", { s: x.data.subject || T("general") }) + " · " + x.data.minutes + " min" }); });
    tasks().forEach(function (t) { if (t.data.done && (t.data.doneAt || "").slice(0, 10) === k) ev.push({ at: t.data.doneAt, ic: "check", msg: T("act_done", { t: t.data.title }) }); });
    habits().forEach(function (h) { if ((h.data.log || {})[k]) ev.push({ at: h.updated_at, ic: "habits", msg: T("act_habit", { t: h.data.name }) }); });
    ev.sort(function (a, b) { return (b.at || "").localeCompare(a.at || ""); });
    return '<div class="card">' + cardHead(T("activity")) + (ev.length ? ev.slice(0, 8).map(function (e) {
      var d = new Date(e.at); return '<div class="act"><span class="tm">' + (isNaN(d) ? "" : hm(d)) + "</span>" + icon(e.ic) + "<span>" + esc(e.msg) + "</span></div>";
    }).join("") : '<div class="small muted">' + T("act_empty") + "</div>") + "</div>";
  }

  function subjColor(s) {
    if (!s) return "var(--text-3)";
    var c = classes().filter(function (x) { return x.data.name === s; })[0]; if (c) return c.data.color;
    var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return COLORS[h % COLORS.length];
  }
  function taskRow(t) {
    var d = t.data, cls = d.done ? "done" : "", due = taskDueMs(t), pr = d.prio || 2;
    if (!d.done && due < Date.now()) cls += " late"; else if (!d.done && d.due === dkey()) cls += " today";
    var when = d.due ? relDay(d.due) + (d.time ? " · " + d.time : "") : T("no_date");
    return '<div class="item ' + cls + '"><button class="check ' + (d.done ? "on" : "") + '" data-action="toggle-task" data-id="' + t.id + '" aria-label="done">' + icon("check") + "</button>" +
      '<div class="grow" data-action="edit-task" data-id="' + t.id + '"><div class="t">' + esc(d.title) + "</div>" +
      '<div class="s"><span class="badge prio-' + pr + '">' + T(pr === 3 ? "high" : pr === 1 ? "low" : "medium") + '</span><span class="due">' + esc(when) + "</span>" +
      (d.subject ? '<span class="sub"><i class="dot" style="background:' + subjColor(d.subject) + '"></i>' + esc(d.subject) + "</span>" : "") + (d.points ? "<span>" + d.points + " " + T("pts") + "</span>" : "") + "</div></div>" +
      '<div class="acts">' + (d.url ? '<a class="btn ghost small icon-only" href="' + esc(d.url) + '" target="_blank" rel="noopener" title="' + T("open_canvas") + '">' + icon("link") + "</a>" : "") +
      (d.done ? "" : '<button class="btn ghost small icon-only" data-action="focus-task" data-id="' + t.id + '" title="' + T("pomo_with") + '">' + icon("focus") + "</button>") + "</div></div>";
  }
  function rangeLabel(a, b) { return fmt(a, { day: "numeric", month: "short" }) + " – " + fmt(b, { day: "numeric", month: "short" }); }
  function weekGroups(list) {
    var groups = {}, order = [], thisWeek = dkey(weekStart(dkey()));
    list.forEach(function (t) { var key = t.data.due ? dkey(weekStart(t.data.due)) : "zz"; if (!groups[key]) { groups[key] = []; order.push(key); } groups[key].push(t); });
    order.sort();
    return order.map(function (key) {
      var items = groups[key], pts = items.reduce(function (a, t) { return a + (t.data.points || 0); }, 0), ttl;
      if (key === "zz") ttl = T("no_date");
      else {
        var a = parseDay(key), diff = Math.round((a - parseDay(thisWeek)) / 6048e5);
        ttl = (diff === 0 ? T("this_week") : diff === 1 ? T("next_week") : diff < 0 ? T("overdue") : T("in_weeks", { n: diff })) + '<span class="wk-range">' + rangeLabel(a, addDays(a, 6)) + "</span>";
      }
      var byDay = {}, days = [], subj = {};
      items.forEach(function (t) { var dk = t.data.due || ""; if (!byDay[dk]) { byDay[dk] = []; days.push(dk); } byDay[dk].push(t); if (t.data.subject) subj[t.data.subject] = (subj[t.data.subject] || 0) + 1; });
      days.sort();
      return '<section class="week-group"><div class="wk-head"><h3>' + ttl + '</h3><span class="wk-meta">' + T("n_tasks", { n: items.length }) + (pts ? " · " + pts + " " + T("pts") : "") + "</span></div>" +
        '<div class="row wrap" style="gap:6px">' + Object.keys(subj).map(function (s) { return '<span class="chip"><i class="dot" style="background:' + subjColor(s) + '"></i>' + esc(s) + " · " + subj[s] + "</span>"; }).join("") + "</div>" +
        days.map(function (dk) {
          return '<div class="day-label">' + (dk ? esc(relDay(dk)) + " · " + fmt(parseDay(dk), { weekday: "long", day: "numeric" }) : "") + '</div><div class="list">' +
            byDay[dk].sort(function (x, y) { return (x.data.subject || "").localeCompare(y.data.subject || "") || (y.data.prio || 1) - (x.data.prio || 1); }).map(taskRow).join("") + "</div>";
        }).join("") + "</section>";
    }).join("");
  }

  views.tareas = function () {
    var k = dkey(), body, open = tasksOpen();
    if (taskFilter === "semanas") body = open.length ? weekGroups(open) : '<div class="card">' + emptyBox("inbox", T("nothing_pending")) + "</div>";
    else if (taskFilter === "hoy") { var l = open.filter(function (t) { return t.data.due && t.data.due <= k; }); body = '<div class="card">' + (l.length ? '<div class="list">' + l.map(taskRow).join("") + "</div>" : emptyBox("check", T("nothing_today"))) + "</div>"; }
    else if (taskFilter === "materias") {
      var by = {}; open.forEach(function (t) { var s = t.data.subject || T("no_subject"); (by[s] = by[s] || []).push(t); });
      body = Object.keys(by).sort().map(function (s) {
        var pts = by[s].reduce(function (a, t) { return a + (t.data.points || 0); }, 0);
        return '<section class="week-group"><div class="wk-head"><h3><i class="dot" style="background:' + subjColor(s) + ';margin-right:8px"></i>' + esc(s) + '</h3><span class="wk-meta">' + T("n_pending", { n: by[s].length }) + (pts ? " · " + pts + " " + T("pts") : "") + '</span></div><div class="list">' + by[s].map(taskRow).join("") + "</div></section>";
      }).join("") || '<div class="card">' + emptyBox("inbox", T("nothing_pending")) + "</div>";
    } else {
      var h = tasks().filter(function (t) { return t.data.done; }).sort(function (a, b) { return (b.data.doneAt || "").localeCompare(a.data.doneAt || ""); }).slice(0, 60);
      body = '<div class="card">' + (h.length ? '<div class="list">' + h.map(taskRow).join("") + "</div>" : emptyBox("check", T("no_done"))) + "</div>";
    }
    var seg = '<div class="seg">' + [["semanas", "by_week"], ["hoy", "today"], ["materias", "by_subject"], ["hechas", "done_f"]].map(function (f) {
      return '<button class="' + (taskFilter === f[0] ? "on" : "") + '" data-action="filter" data-f="' + f[0] + '">' + T(f[1]) + "</button>";
    }).join("") + "</div>";
    return pageHead(T("tasks"), T("sub_tasks", { n: open.length, l: tasksLate().length }), seg + '<button class="btn primary" data-action="new-task">' + icon("plus") + T("tile_task") + "</button>") +
      body + '<button class="fab" data-action="new-task" aria-label="+">' + icon("plus") + "</button>";
  };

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
      '<div id="focusPlayer">' + playerHTML(false) + "</div>" +
      '<button id="btnRain" class="btn ghost small' + (Lofi.rain ? " on" : "") + '" data-action="rain" style="margin-top:12px">' + icon("rain") + T("rain") + "</button></div>" +
      "</div>";
    return pageHead(T("focus"), T("sub_focus")) + '<div class="focus-grid">' + timer + side + "</div>";
  };

  // ---------- calendario ----------
  var HOUR = 56;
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

  function settingsAll() {
    var s = S(), ses = Sync.session;
    function opt(v, cur, txt) { return '<option value="' + v + '"' + (String(cur) === String(v) ? " selected" : "") + ">" + txt + "</option>"; }
    function hoursOpt(cur) { var o = ""; for (var h = 0; h <= 24; h++) o += opt(h, cur, pad(h) + ":00"); return o; }
    function row(label, desc, ctl, auto) { return '<div class="set-row"><div class="lbl"><b>' + label + "</b>" + (desc ? "<span>" + desc + "</span>" : "") + '</div><div class="ctl' + (auto ? " auto" : "") + '">' + ctl + "</div></div>"; }
    function sw(k, on) { return '<input type="checkbox" class="sw" data-set="' + k + '"' + (on ? " checked" : "") + ">"; }
    function num(k, v) { return '<input type="number" min="1" max="180" inputmode="numeric" data-set="' + k + '" value="' + v + '">'; }
    function segs(items, cur, action, attr) { return '<div class="seg">' + items.map(function (x) { return '<button class="' + (cur === x[0] ? "on" : "") + '" data-action="' + action + '" data-' + attr + '="' + x[0] + '">' + x[1] + "</button>"; }).join("") + "</div>"; }
    var acct = ses
      ? '<div class="acct"><span class="avatar">' + esc(initial()) + '</span><div style="flex:1;min-width:0"><b style="display:block">' + esc(userName() || ses.user.email) + '</b><span class="small muted">' + esc(ses.user.email) + " · " + T("synced_note") + "</span></div></div>" +
        '<div class="row wrap" style="margin-top:14px"><button class="btn" data-action="sync-now">' + icon("sync") + T("sync_now") + '</button><button class="btn danger" data-action="logout">' + icon("logout") + T("logout") + "</button></div>"
      : '<div class="acct"><span class="avatar">' + icon("user") + '</span><div><b style="display:block">' + T("guest_t") + '</b><span class="small muted">' + T("guest_d") + "</span></div></div>" +
        '<button class="btn primary" style="margin-top:14px" data-action="show-auth">' + T("sign_in_btn") + "</button>";
    return '<div class="settings">' + pageHead(T("settings"), T("sub_settings")) +
      '<div class="card set-card">' + cardHead(T("account")) + acct + "</div>" +
      '<div class="card set-card">' + cardHead(T("appearance")) +
      row(T("language"), T("lang_d"), segs(I18N.langs, I18N.lang, "lang", "l"), true) +
      row(T("theme"), T("theme_d"), segs([["system", T("theme_system")], ["light", T("theme_light")], ["dark", T("theme_dark")]], theme(), "theme", "t"), true) +
      '<div class="set-row col"><div class="lbl"><b>' + T("background") + "</b><span>" + T("background_d") + '</span></div><div class="bg-pick">' + BGS.map(function (b) { return '<button class="bg-opt' + (bgName() === b ? " on" : "") + '" data-action="set-bg" data-b="' + b + '"><span class="bg-sw bg-' + b + '"></span><small>' + T("bg_" + b) + "</small></button>"; }).join("") + "</div></div>" +
      row(T("accent"), T("accent_d"), '<div class="acc-pick">' + Object.keys(ACCENTS).map(function (k) { return '<button class="acc' + (accentName() === k ? " on" : "") + '" data-action="set-accent" data-a="' + k + '" style="background:' + ACCENTS[k] + '" title="' + k + '"></button>'; }).join("") + "</div>", true) + "</div>" +

      '<div class="card set-card">' + cardHead(T("profile")) + row(T("s_name"), T("name_d"), '<input data-set="name" maxlength="40" value="' + esc(s.name) + '">') +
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
      row(T("allow_notif"), T("rem_note"), '<button class="btn" data-action="notif">' + icon("bell") + T("allow_notif") + "</button>", true) + "</div>" +
      '<div class="card set-card">' + cardHead(T("data")) + row(T("data"), T("data_d"), '<div class="row"><button class="btn" data-action="export">' + icon("download") + T("export") + '</button><label class="btn">' + icon("upload") + T("import") + '<input type="file" accept=".json" data-action="import" class="hidden"></label></div>', true) + "</div>" +
      '<p class="small muted" style="text-align:center">Estudio v' + APP_VERSION + '</p></div>';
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
      '<p class="small muted" style="text-align:center;margin-top:18px">Estudio v' + APP_VERSION + '</p></div>';
  };

  // ===================== formularios =====================
  function openModal(html) { $("#modalCard").innerHTML = html; $("#modal").classList.remove("hidden"); var f = $("#modalCard input"); if (f && window.innerWidth > 900) f.focus(); }
  function closeModal() { $("#modal").classList.add("hidden"); $("#modalCard").innerHTML = ""; }
  // In-app confirmation instead of the browser's native dialog. The first click on an action opens
  // the dialog and returns false; "OK" marks the element and clicks it again, which returns true.
  function confirmed(el, msg, okLabel, danger, ic) {
    if (el && el.getAttribute("data-ok") === "1") { el.removeAttribute("data-ok"); return true; }
    var box = document.createElement("div"); box.className = "dlg"; box.setAttribute("role", "alertdialog"); box.setAttribute("aria-modal", "true");
    box.innerHTML = '<div class="dlg-card"><span class="dlg-ic' + (danger ? " bad" : "") + '">' + icon(ic || (danger ? "trash" : "logout")) + '</span><p class="dlg-msg"></p>' +
      '<div class="dlg-foot"><button class="btn" data-dlg="no">' + esc(T("cancel")) + '</button><button class="btn ' + (danger ? "danger-solid" : "primary") + '" data-dlg="yes">' + esc(okLabel || T("delete")) + "</button></div></div>";
    $(".dlg-msg", box).textContent = msg;
    function done(yes) {
      document.removeEventListener("keydown", key, true); box.classList.add("out"); setTimeout(function () { box.remove(); }, 140);
      if (yes && el && document.body.contains(el)) { el.setAttribute("data-ok", "1"); el.click(); }
    }
    function key(e) { if (e.key === "Escape") { e.stopPropagation(); done(false); } else if (e.key === "Enter") { e.preventDefault(); done(true); } }
    box.addEventListener("click", function (e) { var b = e.target.closest("[data-dlg]"); if (b) done(b.getAttribute("data-dlg") === "yes"); else if (e.target === box) done(false); });
    document.addEventListener("keydown", key, true);
    document.body.appendChild(box); setTimeout(function () { var y = $('[data-dlg="yes"]', box); if (y) y.focus(); }, 30);
    return false;
  }
  function foot(delAction, id, extra, saveAction) {
    return '<div class="modal-foot">' + (id ? '<button class="btn ghost danger" data-action="' + delAction + '" data-id="' + id + '">' + T("delete") + "</button>" : "") +
      '<span class="spacer"></span>' + (extra || "") + '<button class="btn ghost" data-action="close">' + T("cancel") + '</button><button class="btn primary" data-action="' + saveAction + '" data-id="' + (id || "") + '">' + T("save") + "</button></div>";
  }
  function taskForm(t) {
    var d = t ? t.data : Object.assign({ title: "", subject: "", due: dkey(), time: "", prio: 2, notes: "" }, taskPreset || {}); taskPreset = null;
    var subs = {}; tasks().forEach(function (x) { if (x.data.subject) subs[x.data.subject] = 1; }); classes().forEach(function (c) { subs[c.data.name] = 1; });
    openModal("<h2>" + T(t ? "edit_task" : "new_task") + "</h2>" +
      '<label class="f">' + T("what") + '</label><input id="fTitle" value="' + esc(d.title) + '" placeholder="' + T("what_ph") + '">' +
      '<label class="f">' + T((S().mode || "student") === "engineer" ? "area" : "subject") + '</label><input id="fSub" list="subList" value="' + esc(d.subject) + '"><datalist id="subList">' + Object.keys(subs).map(function (s) { return '<option value="' + esc(s) + '">'; }).join("") + "</datalist>" +
      '<div class="grid g2" style="gap:12px"><div><label class="f">' + T("due_date") + '</label><input id="fDue" type="date" value="' + esc(d.due || "") + '"></div><div><label class="f">' + T("time") + '</label><input id="fTime" type="time" value="' + esc(d.time || "") + '"></div></div>' +
      '<label class="f">' + T("priority") + '</label><div class="seg" id="fPrio">' + [[1, "low"], [2, "medium"], [3, "high"]].map(function (p) { return '<button type="button" class="' + ((d.prio || 2) === p[0] ? "on" : "") + '" data-action="prio" data-p="' + p[0] + '">' + T(p[1]) + "</button>"; }).join("") + "</div>" +
      '<div class="grid g2" style="gap:12px"><div><label class="f">' + T("project") + '</label><select id="fProj"><option value="">—</option>' + projects().map(function (p) { return '<option value="' + p.id + '"' + (d.project === p.id ? " selected" : "") + ">" + esc(p.data.name) + "</option>"; }).join("") + "</select></div>" +
      '<div><label class="f">' + T("status") + '</label><select id="fStatus">' + STATUSES.map(function (x) { var cur = d.done ? "done" : d.status || "todo"; return '<option value="' + x + '"' + (cur === x ? " selected" : "") + ">" + T("st_" + x) + "</option>"; }).join("") + "</select></div></div>" +
      '<label class="f">' + T("notes") + '</label><textarea id="fNotes" rows="3">' + esc(d.notes || "") + "</textarea>" +
      foot("del-task", t && t.id, (t && d.url ? '<a class="btn ghost" target="_blank" rel="noopener" href="' + esc(d.url) + '">' + icon("link") + "Canvas</a>" : "") +
        (t && d.due ? '<a class="btn ghost" target="_blank" rel="noopener" href="' + gcalLink(t) + '">' + icon("calendar") + "Google</a>" : ""), "save-task"));
  }
  function swatches(id, cur) { return '<div class="swatches" id="' + id + '" data-color="' + cur + '">' + COLORS.map(function (col) { return '<button type="button" class="' + (col === cur ? "on" : "") + '" style="background:' + col + '" data-action="color" data-c="' + col + '"></button>'; }).join("") + "</div>"; }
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
  function habitForm(h) {
    var d = h ? h.data : { name: "", icon: "📖" };
    openModal("<h2>" + T(h ? "edit_habit" : "new_habit_t") + "</h2>" +
      '<label class="f">' + T("habit") + '</label><input id="hName" value="' + esc(d.name) + '" placeholder="' + T("habit_ph") + '">' +
      '<label class="f">' + T("icon") + '</label><div class="swatches" id="hIcon" data-icon="' + esc(d.icon) + '">' + ["📖", "🧠", "💧", "🏃", "😴", "🧘", "✍️", "💻", "🎸", "🍎"].map(function (i) {
        return '<button type="button" class="emoji' + (i === d.icon ? " on" : "") + '" data-action="icon" data-i="' + i + '">' + i + "</button>";
      }).join("") + "</div>" + foot("del-habit", h && h.id, "", "save-habit"));
  }

  // ===================== modo reloj =====================
  var wakeLock = null, aodOn = false, lastQuote = "";
  function aodEnter() {
    aodOn = true; $("#aod").classList.remove("hidden"); $("#aodBot").innerHTML = botSVG(currentBotState());
    if (!$("#aodFuji").innerHTML) $("#aodFuji").innerHTML = Scene.fujiOutline();
    var scenic = S().aodStyle !== "negro";
    $("#aod").classList.toggle("scenic", scenic);
    if (scenic) {
      var pet = ""; if (S().petals) for (var i = 0; i < 7; i++) pet += '<i class="petal" style="left:' + (Math.random() * 100).toFixed(0) + '%;width:10px;height:7px;animation-duration:' + (14 + Math.random() * 10).toFixed(1) + "s," + (3 + Math.random() * 3).toFixed(1) + "s;animation-delay:-" + (Math.random() * 20).toFixed(1) + 's,0s"></i>';
      $("#aodScene").innerHTML = '<div class="aod-art">' + Scene.art(S().scene) + '</div><div class="aod-branch">' + Scene.branch() + "</div>" + pet + '<div class="aod-shade"></div>';
    } else $("#aodScene").innerHTML = "";
    lastQuote = ""; $("#aodHint").textContent = T("tap_exit");
    try { var el = document.documentElement; if (el.requestFullscreen) el.requestFullscreen().catch(function () { }); } catch (e) { }
    requestWake(); aodTick(); aodShift();
  }
  function aodExit() {
    aodOn = false; $("#aod").classList.add("hidden");
    try { if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen(); } catch (e) { }
    if (wakeLock) { wakeLock.release().catch(function () { }); wakeLock = null; }
  }
  function requestWake() { if ("wakeLock" in navigator) navigator.wakeLock.request("screen").then(function (w) { wakeLock = w; }).catch(function () { }); }
  function aodShift() {
    var i = $("#aodInner"); i.style.left = (50 + (Math.random() * 10 - 5)) + "%"; i.style.top = (48 + (Math.random() * 8 - 4)) + "%";
    var h = new Date().getHours(); $("#aod").classList.toggle("dim", h >= 22 || h < 6);
  }
  function aodTick() {
    var now = new Date(), hh = now.getHours(), st = Timer.st;
    $("#aodTime").textContent = hm(now); $("#aodDate").textContent = longDate(now);
    $("#aodKicker").textContent = T(hh >= 5 && hh < 12 ? "morning" : hh < 18 ? "afternoon" : "night") + " · Estudio" + (window.Lofi && Lofi.playing ? "  ·  ♪ lofi" : "");
    $("#aodTimer").textContent = st.running || st.left ? (st.mode === "focus" ? T("aod_focus") + " " : T("aod_break") + " ") + mmss(Timer.remaining()) + (st.running ? "" : " " + T("aod_paused")) : "";
    var nx = nextItem(), t = tasksOpen()[0], parts = [];
    if (nx && nx.inMin < 1440) parts.push(nx.now ? T("now_label") + ": " + nx.title : nx.title + " · " + T("in_time", { t: dur(nx.inMin) }));
    if (t) parts.push(T("aod_due", { t: t.data.title + (t.data.due ? " · " + relDay(t.data.due) : "") }));
    $("#aodNext").textContent = parts.join("   •   ");
    var q = S().quotes ? quote() : "", qe = $("#aodQuote");
    if (q !== lastQuote) { lastQuote = q; qe.classList.remove("show"); setTimeout(function () { qe.textContent = q ? "“" + q + "”" : ""; qe.classList.add("show"); }, 600); }
  }

  // ===================== música =====================
  var STATIONS = [
    ["rFZHOHl-L8A", "Lofi Girl", "lofi hip hop"], ["5yx6BWlEVcY", "Chillhop", "jazzy lofi"], ["7NOSDKb0HlU", "Chillhop", "lofi beats"],
    ["N0snMcR6aaA", "Lofi Girl", "relaxing piano"], ["jXAEIWcGXwE", "Lofi Girl", "classical"], ["4xDzrJKXOOY", "Lofi Girl", "synthwave"],
    ["JD-kMIpDfnY", "Lofi Girl", "sleep & chill"], ["4t4AQ15yj1M", "Lofi Girl", "christmas lofi"]
  ];
  var radioIdx = -1, panelOn = false;
  function musicPrefs() { try { return JSON.parse(LS.getItem("es.music") || "{}"); } catch (e) { return {}; } }
  function saveMusic() { LS.setItem("es.music", JSON.stringify({ vol: Lofi.volume, track: Lofi.track })); }
  (function () { var m = musicPrefs(); if (typeof m.vol === "number") Lofi.setVolume(m.vol); if (typeof m.track === "number") Lofi.setTrack(m.track); })();
  function nowPlaying() {
    if (radioIdx >= 0) return { t: STATIONS[radioIdx][2], s: STATIONS[radioIdx][1] + " · " + T("live") };
    return { t: Lofi.tracks[Lofi.track], s: "Bit's lofi · " + (Lofi.track + 1) + "/" + Lofi.tracks.length };
  }
  function anyPlaying() { return Lofi.playing || radioIdx >= 0; }
  function eqHTML() { return '<span class="eq on"><i></i><i></i><i></i><i></i></span>'; }
  function playerHTML(big) {
    var np = nowPlaying(), on = anyPlaying();
    return '<div class="player' + (big ? " big" : "") + '"><div class="cover' + (on ? " on" : "") + '">' + (on ? eqHTML() : icon("music")) + '</div>' +
      '<div class="np"><b>' + esc(np.t) + "</b><span>" + esc(np.s) + "</span></div>" +
      '<div class="pctl"><button class="btn ghost icon-only small" data-action="m-prev" title="Previous">' + icon("left") + "</button>" +
      '<button class="btn icon-only play-btn" data-action="m-play" title="Play / pause">' + icon(on ? "pause" : "play") + "</button>" +
      '<button class="btn ghost icon-only small" data-action="m-next" title="Next">' + icon("right") + "</button></div></div>" +
      '<div class="vol-row">' + icon("volume") + '<input type="range" min="0" max="1" step="0.02" value="' + Lofi.volume + '" data-action="vol" aria-label="' + T("vol") + '"><span class="vol-n" data-voln>' + Math.round(Lofi.volume * 100) + "</span></div>";
  }
  function panelHTML() {
    var tr = Lofi.tracks.map(function (n, i) { var on = radioIdx < 0 && Lofi.track === i; return '<button class="m-item' + (on ? " on" : "") + '" data-action="m-track" data-i="' + i + '">' + (on && Lofi.playing ? eqHTML() : '<span class="m-n">' + (i + 1) + "</span>") + "<span>" + esc(n) + "</span></button>"; }).join("");
    var st = STATIONS.map(function (x, i) { var on = radioIdx === i; return '<button class="m-item' + (on ? " on" : "") + '" data-action="m-radio" data-i="' + i + '">' + (on ? eqHTML() : icon("radio")) + "<span>" + esc(x[2]) + "<small>" + esc(x[1]) + "</small></span></button>"; }).join("");
    return '<div class="mp-head"><b>' + T("music") + '</b><button class="btn ghost icon-only small" data-action="music-panel">' + icon("x") + "</button></div>" +
      playerHTML(true) +
      '<div class="mp-sec">' + T("bit_tracks") + ' <span class="muted">· offline</span></div><div class="m-list">' + tr + "</div>" +
      '<div class="mp-sec">' + T("live_radio") + ' <span class="muted">· YouTube</span></div><div class="m-list">' + st + "</div>" +
      '<button class="btn ghost block' + (Lofi.rain ? " on" : "") + '" data-action="rain" style="margin-top:12px">' + icon("rain") + T("rain") + "</button>";
  }
  function musicUI() {
    var on = anyPlaying();
    var b = $("#tbMusic"); if (b) { b.classList.toggle("on", on); b.innerHTML = on ? eqHTML() : icon("music"); }
    var pn = $("#musicPanel"); if (pn && panelOn) pn.innerHTML = panelHTML();
    var fp = $("#focusPlayer"); if (fp) fp.innerHTML = playerHTML(false);
    var r = $("#btnRain"); if (r) r.classList.toggle("on", Lofi.rain);
  }
  function togglePanel(force) {
    panelOn = force === undefined ? !panelOn : force;
    var pn = $("#musicPanel");
    if (!pn) { pn = document.createElement("div"); pn.id = "musicPanel"; pn.className = "mpanel hidden"; document.body.appendChild(pn); }
    pn.classList.toggle("hidden", !panelOn);
    if (panelOn) pn.innerHTML = panelHTML();
  }
  function radioCmd(func, args) { var f = $("#radioFrame iframe"); if (f) try { f.contentWindow.postMessage(JSON.stringify({ event: "command", func: func, args: args || [] }), "*"); } catch (e) { } }
  function playRadio(i) {
    var box = $("#radio"), fr = $("#radioFrame");
    if (Lofi.playing) Lofi.stop();
    radioIdx = i;
    fr.innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + STATIONS[i][0] + '?autoplay=1&playsinline=1&enablejsapi=1" title="' + esc(STATIONS[i][2]) + '" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>';
    $(".radio-t", box).textContent = STATIONS[i][1] + " · " + STATIONS[i][2]; $(".radio-eq", box).innerHTML = eqHTML(); radioBig(false);
    box.classList.remove("hidden");
    var f = $("iframe", fr); f.addEventListener("load", function () { setTimeout(function () { radioCmd("setVolume", [Math.round(Lofi.volume * 100)]); }, 900); });
    musicUI();
  }
  // The live stream plays in a compact bar; the video only shows when expanded.
  function radioBig(on) {
    var box = $("#radio"); if (!box) return;
    if (on === undefined) on = !box.classList.contains("big");
    box.classList.toggle("big", on);
    var b = $("#radioBig"); if (b) { b.innerHTML = icon(on ? "shrink" : "expand"); b.title = T(on ? "radio_small" : "radio_video"); }
  }
  function stopRadio() { radioIdx = -1; $("#radioFrame").innerHTML = ""; $("#radio").classList.add("hidden"); musicUI(); }
  function musicToggle() {
    if (radioIdx >= 0) { stopRadio(); return; }
    Lofi.toggle(); musicUI();
  }
  function musicStep(d) {
    if (radioIdx >= 0) { playRadio((radioIdx + d + STATIONS.length) % STATIONS.length); return; }
    Lofi.setTrack(Lofi.track + d); if (!Lofi.playing) Lofi.play(); saveMusic(); musicUI();
  }
  function setVol(v) {
    Lofi.setVolume(v); radioCmd("setVolume", [Math.round(v * 100)]); saveMusic();
    $$("[data-voln]").forEach(function (n) { n.textContent = Math.round(v * 100); });
    $$('input[data-action="vol"]').forEach(function (n) { if (+n.value !== v) n.value = v; });
  }
  function toggleFullscreen() {
    var d = document, el = d.documentElement;
    try {
      if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d);
      else if (el.requestFullscreen) el.requestFullscreen({ navigationUI: "hide" }).catch(function () { toast(T("t_fs_install")); });
      else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
      else toast(T("t_fs_ios"));
    } catch (e) { toast(T("t_fs_na")); }
  }

  // ===================== render =====================
  var NAV = { inicio: "nav_home", foco: "nav_focus", tareas: "nav_tasks", calendario: "nav_cal", proyectos: "nav_projects", notas: "nav_notes", pizarra: "nav_board", habitos: "nav_habits", ajustes: "nav_settings", mas: "nav_more" };
  function initial() { var n = userName() || (Sync.session ? Sync.session.user.email : ""); return n ? n.trim().charAt(0).toUpperCase() : "?"; }
  function chrome() {
    $$("[data-route]").forEach(function (a) { var r = a.getAttribute("data-route"), lb = $(".lb", a); if (lb) lb.textContent = T(NAV[r]); a.setAttribute("aria-label", T(NAV[r])); });
    applyMode(); sideTitles();
    $("#navTools").textContent = T("tools"); var tbs = $("#tbSearch"); if (tbs) tbs.textContent = T("search"); $("#navMusic").textContent = T("music");
    $("#radioClose").innerHTML = icon("x");
    var ses = Sync.session;
    $("#hAvatar").innerHTML = ses ? esc(initial()) : icon("user");
    $("#userCard").innerHTML = '<span class="avatar">' + (ses ? esc(initial()) : icon("user")) + '</span><span class="u"><b>' + esc(ses ? userName() || ses.user.email.split("@")[0] : T("guest_short")) + "</b><span>" + esc(ses ? ses.user.email : T("sign_in_btn")) + "</span></span>";
    musicUI();
  }
  function render() {
    if (!appOn) return;
    var r = (location.hash || "#inicio").slice(1); if (r === "horario") r = "calendario"; if (!views[r]) r = "inicio";
    if (r === route && $("#view [data-keep]") && ($("#view [data-keep-always]") || (document.activeElement && document.activeElement.closest && document.activeElement.closest("[data-keep]")))) { clock(); return; }
    var changed = r !== route; route = r;
    var v = $("#view"), y = window.scrollY;
    v.innerHTML = views[r]();
    if (changed) { v.style.animation = "none"; v.offsetHeight; v.style.animation = ""; window.scrollTo(0, 0); calScrolled = false; } else window.scrollTo(0, y);
    $$("[data-route]").forEach(function (a) { a.classList.toggle("active", a.getAttribute("data-route") === r); });
    var n = tasksLate().length + tasksToday().length, nc = $("#navCount"); nc.textContent = n; nc.classList.toggle("hidden", !n);
    if (r === "notas" && $("#inkPages")) { var inb = Store.get(noteSel); if (inb) inkMount(inb); }
    if (r === "notas") { var dv = $("#diagView"), dc = $("#diagCode"); if (dv && dc) renderMermaid(dv, dc.value); renderMdDiagrams($("#notePrev")); }
    if (r === "calendario") {
      var sc = $("#calScroll");
      if (sc) { if (!calScrolled) { var now = new Date(); sc.scrollTop = Math.max(0, (now.getHours() - S().dayFrom - 1) * HOUR); calScrolled = true; } else sc.scrollTop = calRender.top || 0; sc.addEventListener("scroll", function () { calRender.top = sc.scrollTop; }); }
    }
    clock();
  }
  var calRender = { top: 0 };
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
    if (route === "calendario") { var cn = $("#calNow"); if (cn) cn.style.top = ((now.getHours() * 60 + now.getMinutes() - S().dayFrom * 60) / 60 * HOUR) + "px"; }
    if (aodOn) aodTick();
  }
  function syncLang() { var l = S().lang; if (l && l !== I18N.lang) { I18N.set(l); if (appOn) chrome(); } }


  // ===================== proyectos, notas y pizarras =====================
  var STATUSES = ["todo", "doing", "done"], taskPreset = null;
  function projects() { return Store.list("project").sort(function (a, b) { return (a.data.order || 0) - (b.data.order || 0) || (a.data.name || "").localeCompare(b.data.name || ""); }); }
  function notes() { return Store.list("note").sort(function (a, b) { return (b.data.pinned ? 1 : 0) - (a.data.pinned ? 1 : 0) || (b.updated_at || "").localeCompare(a.updated_at || ""); }); }
  function boards() { return Store.list("board").sort(function (a, b) { return (b.updated_at || "").localeCompare(a.updated_at || ""); }); }
  function projTasks(pid) { return tasks().filter(function (t) { return t.data.project === pid; }); }
  function taskStatus(t) { return t.data.done ? "done" : t.data.status || "todo"; }
  function projById(id) { var p = id ? Store.get(id) : null; return p && p.kind === "project" ? p : null; }
  function projChip(id) { var p = projById(id); return p ? '<span class="chip"><i class="dot" style="background:' + p.data.color + '"></i>' + esc(p.data.name) + "</span>" : ""; }
  function ago(iso) {
    if (!iso) return ""; var m = Math.round((Date.now() - new Date(iso)) / 60000);
    return m < 1 ? T("just_now") : m < 60 ? T("min_ago", { n: m }) : m < 1440 ? T("h_ago", { n: Math.round(m / 60) }) : fmt(new Date(iso), { day: "numeric", month: "short" });
  }
  var projSel = LS.getItem("es.proj") || "", noteSel = "", noteQ = "";

  // ---- proyectos (tablero kanban) ----
  views.proyectos = function () {
    var ps = projects();
    if (!projById(projSel)) projSel = ps.length ? ps[0].id : "";
    var head = pageHead(T("projects"), T("sub_projects"), '<button class="btn primary" data-action="new-project">' + icon("plus") + T("new_project") + "</button>");
    if (!ps.length) return head + '<div class="card">' + emptyBox("board", T("no_projects")) + '<div style="text-align:center;margin-top:-8px"><button class="btn primary" data-action="new-project">' + icon("plus") + T("new_project") + "</button></div></div>";
    var tabs = '<div class="ptabs">' + ps.map(function (p) {
      var n = projTasks(p.id).filter(function (t) { return !t.data.done; }).length;
      return '<button class="ptab' + (p.id === projSel ? " on" : "") + '" data-action="pick-project" data-id="' + p.id + '"><i class="dot" style="background:' + p.data.color + '"></i>' + esc(p.data.name) + (n ? '<span class="count">' + n + "</span>" : "") + "</button>";
    }).join("") + "</div>";
    var p = projById(projSel), list = projTasks(p.id), done = list.filter(function (t) { return t.data.done; }).length;
    var pct = list.length ? Math.round(done / list.length * 100) : 0;
    var pn = notes().filter(function (n) { return n.data.project === p.id; }), pb = boards().filter(function (b) { return b.data.project === p.id; });
    var info = '<div class="card proj-info"><div class="pi-main"><div class="pi-title"><i class="dot" style="background:' + p.data.color + '"></i><h2>' + esc(p.data.name) + "</h2></div>" +
      (p.data.desc ? '<p class="muted">' + esc(p.data.desc) + "</p>" : "") +
      '<div class="pi-prog"><div class="bar"><i style="width:' + pct + '%"></i></div><span class="small muted">' + T("x_of_y", { a: done, b: list.length }) + " · " + pct + "%</span></div></div>" +
      '<div class="pi-side"><button class="btn ghost small" data-action="proj-notes" data-id="' + p.id + '">' + icon("note") + T("nav_notes") + " · " + pn.length + "</button>" +
      '<button class="btn ghost small" data-action="proj-board" data-id="' + p.id + '">' + icon("pen") + T("nav_board") + " · " + pb.length + "</button>" +
      '<button class="btn ghost small icon-only" data-action="edit-project" data-id="' + p.id + '" title="' + T("edit") + '">' + icon("settings") + "</button></div></div>";
    var cols = STATUSES.map(function (st) {
      var items = list.filter(function (t) { return taskStatus(t) === st; }).sort(function (a, b) { return taskDueMs(a) - taskDueMs(b); });
      return '<div class="kcol" data-drop="' + st + '"><div class="kcol-head"><span class="kdot k-' + st + '"></span><b>' + T("st_" + st) + '</b><span class="count">' + items.length + '</span><span class="spacer"></span>' +
        '<button class="btn ghost small icon-only" data-action="kadd" data-st="' + st + '" title="' + T("tile_task") + '">' + icon("plus") + "</button></div>" +
        '<div class="kcards">' + items.map(kcard).join("") + (items.length ? "" : '<div class="kempty">' + T("drop_here") + "</div>") + "</div></div>";
    }).join("");
    return head + tabs + info + '<div class="kanban">' + cols + "</div>";
  };
  function kcard(t) {
    var d = t.data, pr = d.prio || 2, st = taskStatus(t), i = STATUSES.indexOf(st);
    var late = !d.done && d.due && taskDueMs(t) < Date.now();
    return '<div class="kcard' + (d.done ? " done" : "") + '" draggable="true" data-drag="' + t.id + '"><div class="kc-t" data-action="edit-task" data-id="' + t.id + '">' + esc(d.title) + "</div>" +
      '<div class="kc-m"><span class="badge prio-' + pr + '">' + T(pr === 3 ? "high" : pr === 1 ? "low" : "medium") + "</span>" + (d.due ? '<span class="' + (late ? "late" : "") + '">' + icon("calendar", "mini") + esc(relDay(d.due)) + (d.time ? " " + d.time : "") + "</span>" : "") +
      '<span class="spacer"></span>' + (i > 0 ? '<button class="kmv" data-action="kmove" data-id="' + t.id + '" data-st="' + STATUSES[i - 1] + '" title="←">' + icon("left") + "</button>" : "") +
      (i < 2 ? '<button class="kmv" data-action="kmove" data-id="' + t.id + '" data-st="' + STATUSES[i + 1] + '" title="→">' + icon("right") + "</button>" : "") + "</div></div>";
  }
  function moveTask(id, st) {
    var t = Store.get(id); if (!t || taskStatus(t) === st) return;
    Store.patch(id, { status: st, done: st === "done", doneAt: st === "done" ? new Date().toISOString() : "" });
    if (st === "done") { celebrate(); chime("break"); }
    render();
  }
  document.addEventListener("dragstart", function (e) { var c = e.target.closest && e.target.closest("[data-drag]"); if (!c) return; e.dataTransfer.setData("text/plain", c.getAttribute("data-drag")); c.classList.add("dragging"); });
  document.addEventListener("dragend", function (e) { var c = e.target.closest && e.target.closest("[data-drag]"); if (c) c.classList.remove("dragging"); $$(".kcol.over").forEach(function (x) { x.classList.remove("over"); }); });
  document.addEventListener("dragover", function (e) { var col = e.target.closest && e.target.closest("[data-drop]"); if (!col) return; e.preventDefault(); $$(".kcol.over").forEach(function (x) { if (x !== col) x.classList.remove("over"); }); col.classList.add("over"); });
  document.addEventListener("drop", function (e) { var col = e.target.closest && e.target.closest("[data-drop]"); if (!col) return; e.preventDefault(); moveTask(e.dataTransfer.getData("text/plain"), col.getAttribute("data-drop")); });
  function projectForm(p) {
    var d = p ? p.data : { name: "", desc: "", color: COLORS[projects().length % COLORS.length] };
    openModal("<h2>" + T(p ? "edit_project" : "new_project") + "</h2>" +
      '<label class="f">' + T("name") + '</label><input id="pName" value="' + esc(d.name) + '" placeholder="' + T("project_ph") + '">' +
      '<label class="f">' + T("description") + '</label><textarea id="pDesc" rows="2">' + esc(d.desc || "") + "</textarea>" +
      '<label class="f">' + T("color") + "</label>" + swatches("pColor", d.color) + foot("del-project", p && p.id, "", "save-project"));
  }

  // ---- biblioteca: carpetas, notas (Markdown) y pizarras (Excalidraw) ----
  var openFolders = JSON.parse(LS.getItem("es.open") || "{}"), folderSel = "", noteMode = LS.getItem("es.nmode") || "edit";
  function folders() { return Store.list("folder").sort(function (a, b) { return (a.data.name || "").localeCompare(b.data.name || ""); }); }
  function docs() { return Store.list("note").concat(Store.list("board"), Store.list("diagram"), Store.list("notebook")); }
  function folderPath(fid) { var out = [], f = fid ? Store.get(fid) : null, guard = 0; while (f && f.kind === "folder" && guard++ < 20) { out.unshift(f); f = f.data.parent ? Store.get(f.data.parent) : null; } return out; }
  function mdInline(x) {
    x = esc(x);
    return x.replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/__(.+?)__/g, "<b>$1</b>").replace(/(^|[^*])\*([^*\s][^*]*)\*/g, "$1<i>$2</i>")
      .replace(/==(.+?)==/g, "<mark>$1</mark>").replace(/~~(.+?)~~/g, "<s>$1</s>").replace(/\[([^\]]+)\]\(((?:https?|mailto):[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
      .replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g, '$1<a href="$2" target="_blank" rel="noopener">$2</a>');
  }
  function mdLite(src) {
    var lines = String(src || "").replace(/\r/g, "").split("\n"), out = [], i = 0, list = null, inline = mdInline;
    function closeList() { if (list) { out.push("</" + list + ">"); list = null; } }
    function cells(r) { r = r.trim().replace(/^\|/, "").replace(/\|$/, ""); return r.split("|").map(function (c) { return c.trim(); }); }
    function isSep(r) { return /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(r); }
    while (i < lines.length) {
      var ln = lines[i], m;
      if (/^\s*```/.test(ln)) {
        closeList(); var lang = ln.trim().slice(3).trim(), code = []; i++;
        while (i < lines.length && !/^\s*```/.test(lines[i])) code.push(lines[i++]);
        out.push('<pre data-lang="' + esc(lang) + '"><code>' + esc(code.join("\n")) + "</code></pre>"); i++; continue;
      }
      if (ln.indexOf("|") >= 0 && i + 1 < lines.length && isSep(lines[i + 1])) {
        closeList(); var head = cells(ln), al = cells(lines[i + 1]).map(function (c) { return /^:-+:$/.test(c) ? "center" : /-:$/.test(c) ? "right" : ""; });
        var th = head.map(function (c, k) { return "<th" + (al[k] ? ' style="text-align:' + al[k] + '"' : "") + ">" + inline(c) + "</th>"; }).join(""); i += 2; var trs = "";
        while (i < lines.length && lines[i].indexOf("|") >= 0 && lines[i].trim()) {
          var cs = cells(lines[i]); while (cs.length < head.length) cs.push("");
          trs += "<tr>" + cs.slice(0, head.length).map(function (c, k) { return "<td" + (al[k] ? ' style="text-align:' + al[k] + '"' : "") + ">" + inline(c) + "</td>"; }).join("") + "</tr>"; i++;
        }
        out.push('<div class="tbl"><table><thead><tr>' + th + "</tr></thead><tbody>" + trs + "</tbody></table></div>"); continue;
      }
      if ((m = ln.match(/^\s*(?:Q|P):\s*(.+)$/)) && i + 1 < lines.length && /^\s*(?:A|R):\s*/.test(lines[i + 1])) {
        closeList(); var ans = [lines[i + 1].replace(/^\s*(?:A|R):\s*/, "")]; i += 2;
        while (i < lines.length && lines[i].trim() !== "" && !/^\s*(?:Q|P):/.test(lines[i]) && !/^#/.test(lines[i])) ans.push(lines[i++]);
        out.push('<div class="fc" data-action="fc-flip"><div class="fc-q">' + inline(m[1]) + '</div><div class="fc-a">' + ans.map(inline).join("<br>") + '</div><span class="fc-hint">' + T("fc_tap") + "</span></div>"); continue;
      }
      if ((m = ln.match(/^(\s*)[-*+] \[( |x|X)\] (.*)$/))) { if (list !== "ul") { closeList(); out.push("<ul>"); list = "ul"; } out.push('<li class="todo' + (m[2] !== " " ? " ok" : "") + '" style="--in:' + Math.floor(m[1].length / 2) + '" data-action="md-check" data-ln="' + i + '">' + inline(m[3]) + "</li>"); i++; continue; }
      if ((m = ln.match(/^(\s*)[-*+] (.*)$/))) { if (list !== "ul") { closeList(); out.push("<ul>"); list = "ul"; } out.push('<li style="--in:' + Math.floor(m[1].length / 2) + '">' + inline(m[2]) + "</li>"); i++; continue; }
      if ((m = ln.match(/^(\s*)(\d+)[.)] (.*)$/))) { if (list !== "ol") { closeList(); out.push('<ol start="' + m[2] + '">'); list = "ol"; } out.push('<li style="--in:' + Math.floor(m[1].length / 2) + '">' + inline(m[3]) + "</li>"); i++; continue; }
      closeList();
      if ((m = ln.match(/^\s*>\s?\[!(\w+)\]\s*(.*)$/))) {
        var kind = m[1].toLowerCase(), body = m[2] ? [m[2]] : []; i++;
        while (i < lines.length && /^\s*>/.test(lines[i])) body.push(lines[i++].replace(/^\s*>\s?/, ""));
        var ck = { note: "info", info: "info", tip: "tip", important: "tip", warning: "warn", caution: "warn", danger: "warn" }[kind] || "info";
        out.push('<div class="callout ' + ck + '"><b>' + esc(m[1].charAt(0).toUpperCase() + m[1].slice(1).toLowerCase()) + "</b>" + mdLite(body.join("\n")) + "</div>"); continue;
      }
      if (/^\s*>/.test(ln)) { var q = []; while (i < lines.length && /^\s*>/.test(lines[i])) q.push(lines[i++].replace(/^\s*>\s?/, "")); out.push("<blockquote>" + mdLite(q.join("\n")) + "</blockquote>"); continue; }
      if ((m = ln.match(/^(#{1,6})\s+(.*)$/))) { var lv = Math.min(m[1].length, 5); out.push("<h" + lv + ">" + inline(m[2].replace(/\s*#+\s*$/, "")) + "</h" + lv + ">"); }
      else if (/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(ln)) out.push("<hr>");
      else if (ln.trim() === "") out.push('<div class="gap"></div>');
      else out.push("<p>" + inline(ln) + "</p>");
      i++;
    }
    closeList();
    return out.join("").replace(/(<div class="gap"><\/div>){2,}/g, '<div class="gap"></div>');
  }
  // In the preview, skip a first "# Title" line that repeats the note's own title.
  function mdNote(body, title) {
    var ls = String(body || "").split("\n"), k = 0; while (k < ls.length && !ls[k].trim()) k++;
    var m = ls[k] && ls[k].match(/^#{1,2}\s+(.*)$/);
    if (m && title && m[1].trim().toLowerCase() === String(title).trim().toLowerCase()) ls.splice(0, k + 1);
    return mdLite(ls.join("\n"));
  }
  function docIcon(x) { return x.kind === "notebook" ? "notebook" : x.kind === "board" ? "pen" : x.kind === "diagram" ? ((DIAGRAMS[x.data.type] || {}).ic || "workflow") : "note"; }
  function docTitle(x) { return x.data.title || T("untitled"); }
  function fileRow(x, depth, cur) {
    return '<button class="tr-row file' + (cur && cur.id === x.id ? " on" : "") + '" style="--d:' + depth + '" data-action="open-doc" data-id="' + x.id + '"><span class="tr-caret"></span>' + icon(docIcon(x)) + '<span class="tr-name">' + esc(docTitle(x)) + "</span>" + (x.data.pinned ? icon("pin", "mini") : "") + "</button>";
  }
  function treeHTML(parent, depth, cur, ds) {
    var html = "";
    folders().filter(function (f) { return (f.data.parent || "") === parent; }).forEach(function (f) {
      var open = !!openFolders[f.id], n = ds.filter(function (x) { return x.data.folder === f.id; }).length;
      html += '<div class="tr-row folder' + (folderSel === f.id ? " sel" : "") + '" style="--d:' + depth + '" data-action="toggle-folder" data-id="' + f.id + '"><span class="tr-caret' + (open ? " open" : "") + '">' + icon("right") + "</span>" + icon("folder") +
        '<span class="tr-name">' + esc(f.data.name) + '</span><span class="tr-n">' + (n || "") + '</span><span class="tr-acts"><span data-action="new-pick" data-id="' + f.id + '" title="' + T("nc_title") + '">' + icon("plus") + '</span><span data-action="folder-menu" data-id="' + f.id + '" title="' + T("edit") + '">' + icon("dots") + "</span></span></div>";
      if (open) html += treeHTML(f.id, depth + 1, cur, ds);
    });
    ds.filter(function (x) { return (x.data.folder || "") === parent; }).sort(function (a, b) { return (b.data.pinned ? 1 : 0) - (a.data.pinned ? 1 : 0) || docTitle(a).localeCompare(docTitle(b)); }).forEach(function (x) { html += fileRow(x, depth, cur); });
    return html;
  }
  views.notas = function () {
    var ds = docs(), q = noteQ.toLowerCase();
    var cur = noteSel ? Store.get(noteSel) : null; if (cur && ["note", "board", "diagram", "notebook"].indexOf(cur.kind) < 0) cur = null;
    var list;
    if (q) {
      var hits = ds.filter(function (x) { return (docTitle(x) + " " + (x.data.body || "")).toLowerCase().indexOf(q) >= 0; });
      list = hits.length ? hits.map(function (x) { var fp = folderPath(x.data.folder).map(function (f) { return f.data.name; }).join(" / "); return fileRow(x, 0, cur).replace("</button>", (fp ? '<span class="tr-path">' + esc(fp) + "</span>" : "") + "</button>"); }).join("") : '<p class="small muted" style="padding:10px">' + T("no_results") + "</p>";
    } else list = ds.length || folders().length ? treeHTML("", 0, cur, ds) : emptyBox("folder", T("lib_empty"));
    var side = '<div class="n-side"><div class="n-tools"><div class="n-search">' + icon("search") + '<input id="noteQ" placeholder="' + T("search_notes") + '" value="' + esc(noteQ) + '"></div>' +
      '<button class="btn ghost small icon-only" data-action="new-folder" title="' + T("new_folder") + '">' + icon("folderplus") + "</button></div>" +
      '<div class="n-list tree" data-action="tree-bg">' + list + "</div>" +
      '<div class="n-foot"><button class="btn primary small" data-action="new-pick" data-id="' + folderSel + '">' + icon("plus") + T("nc_new") + '</button><button class="btn ghost small" data-action="new-folder">' + icon("folderplus") + T("new_folder") + "</button></div></div>";
    var ed;
    if (cur) {
      var d = cur.data, crumbs = folderPath(d.folder).map(function (f) { return esc(f.data.name); });
      var folderOpts = '<option value="">' + T("root") + "</option>" + (function walk(par, pre) { return folders().filter(function (f) { return (f.data.parent || "") === par; }).map(function (f) { return '<option value="' + f.id + '"' + (d.folder === f.id ? " selected" : "") + ">" + pre + esc(f.data.name) + "</option>" + walk(f.id, pre + "— "); }).join(""); })("", "");
      var bar = '<div class="n-bar"><button class="btn ghost small icon-only n-back" data-action="close-note">' + icon("left") + "</button>" +
        '<button class="btn ghost small icon-only hide-sm" data-action="tree-toggle" title="' + T("tree_toggle") + '">' + icon("sidebar") + "</button>" +
        '<label class="btn ghost small icon-only sel-ic" title="' + T("move_to") + '">' + icon("folder") + '<select id="docFolder">' + folderOpts + "</select></label>" +
        '<button class="btn ghost small icon-only" data-action="doc-full" title="' + T("full_screen") + '">' + icon("expand") + "</button>" +
        '<span class="spacer"></span><span class="small muted nowrap" id="noteSaved">' + ago(cur.updated_at) + "</span>";
      if (cur.kind === "diagram") {
        ed = '<div class="n-editor dged" data-keep>' + bar + '<a class="btn ghost small" target="_blank" rel="noopener" href="https://mermaid.js.org/intro/syntax-reference.html" title="Docs">' + T("syntax") + "</a>" +
          '<button class="btn ghost small icon-only" data-action="dl-svg" title="SVG">' + icon("download") + '</button><button class="btn ghost small icon-only" data-action="dl-pdf" title="PDF">' + icon("printer") + '</button><button class="btn ghost small icon-only" data-action="del-note" title="' + T("delete") + '">' + icon("trash") + "</button></div>" +
          '<input id="noteTitle" class="n-title small-t" placeholder="' + T("untitled") + '" value="' + esc(d.title || "") + '">' +
          '<div class="n-panes"><textarea id="diagCode" class="n-body code" spellcheck="false">' + esc(d.code || "") + '</textarea><div class="mmd big" id="diagView"><div class="small muted">' + T("loading") + "</div></div></div></div>";
      } else if (cur.kind === "notebook") {
        ed = '<div class="n-editor inked" data-keep data-keep-always>' + bar + '<button class="btn ghost small icon-only" data-action="ink-pdf" title="' + T("dl_pdf") + '">' + icon("printer") + '</button><button class="btn ghost small icon-only" data-action="del-note" title="' + T("delete") + '">' + icon("trash") + "</button></div>" +
          '<input id="noteTitle" class="n-title small-t" placeholder="' + T("untitled") + '" value="' + esc(d.title || "") + '">' + inkToolbar(d) + '<div class="ink-pages" id="inkPages"></div></div>';
      } else if (cur.kind === "board") {
        ed = '<div class="n-editor wbed" data-keep data-keep-always>' + bar + '<button class="btn ghost small icon-only" data-action="del-note" title="' + T("delete") + '">' + icon("trash") + "</button></div>" +
          '<input id="noteTitle" class="n-title small-t" placeholder="' + T("untitled") + '" value="' + esc(d.title || "") + '">' +
          '<iframe id="wbFrame" class="wb-frame" src="board.html" title="Whiteboard"></iframe></div>';
      } else {
        var seg = '<div class="seg mini">' + [["edit", "pen"], ["split", "columns"], ["preview", "eye"]].map(function (m) { return '<button class="' + (noteMode === m[0] ? "on" : "") + '" data-action="note-mode" data-m="' + m[0] + '" title="' + T("mode_" + m[0]) + '">' + icon(m[1]) + "</button>"; }).join("") + "</div>";
        ed = '<div class="n-editor mode-' + noteMode + '" data-keep>' + bar + seg +
          '<select id="noteProj" class="small-sel hide-sm"><option value="">' + T("no_project") + "</option>" + projects().map(function (p) { return '<option value="' + p.id + '"' + (d.project === p.id ? " selected" : "") + ">" + esc(p.data.name) + "</option>"; }).join("") + "</select>" +
          '<button class="btn ghost small icon-only' + (d.pinned ? " on" : "") + '" data-action="pin-note" title="' + T("pin") + '">' + icon("pin") + "</button>" +
          '<button class="btn ghost small icon-only" data-action="ask-bit-note" title="Bit">' + icon("sparkle") + "</button>" +
          '<button class="btn ghost small icon-only" data-action="dl-md" title="' + T("dl_md") + '">' + icon("download") + "</button>" +
          '<button class="btn ghost small icon-only" data-action="dl-pdf" title="' + T("dl_pdf") + '">' + icon("printer") + "</button>" +
          '<button class="btn ghost small icon-only" data-action="del-note" title="' + T("delete") + '">' + icon("trash") + "</button></div>" +
          '<input id="noteTitle" class="n-title" placeholder="' + T("untitled") + '" value="' + esc(d.title || "") + '">' +
          '<div class="n-panes"><textarea id="noteBody" class="n-body" spellcheck="true" placeholder="' + T("note_ph") + '">' + esc(d.body || "") + "</textarea>" +
          '<div class="n-preview md" id="notePrev">' + (mdNote(d.body, d.title) || '<p class="muted">' + T("empty_note") + "</p>") + "</div></div></div>";
      }
    } else ed = '<div class="n-editor n-none">' + emptyBox("note", T("pick_note")) + '<div class="row" style="justify-content:center;gap:8px;margin-top:-6px"><button class="btn primary" data-action="new-pick" data-id="' + folderSel + '">' + icon("plus") + T("nc_new") + '</button><button class="btn" data-action="new-folder">' + icon("folderplus") + T("new_folder") + "</button></div></div>";
    return pageHead(T("nav_notes"), T("sub_notes"), '<button class="btn" data-action="new-folder">' + icon("folderplus") + T("new_folder") + '</button><button class="btn primary" data-action="new-pick" data-id="' + folderSel + '">' + icon("plus") + T("nc_new") + "</button>") + '<div class="notes' + (cur ? " editing" : "") + (treeOff && cur ? " tree-off" : "") + '">' + side + ed + "</div>";
  };
  var noteTimer = null;
  function saveNoteSoon() {
    clearTimeout(noteTimer);
    noteTimer = setTimeout(function () {
      var n = Store.get(noteSel); if (!n) return;
      var t = $("#noteTitle"), b = $("#noteBody");
      Store.put(n.kind, Object.assign({}, n.data, { title: t ? t.value : n.data.title, body: b ? b.value : n.data.body }), n.id);
      var sv = $("#noteSaved"); if (sv) sv.textContent = T("saved");
    }, 450);
  }
  document.addEventListener("input", function (e) {
    var id = e.target.id;
    if (id === "noteTitle" || id === "noteBody") { saveNoteSoon(); if (id === "noteBody" || id === "noteTitle") { var nbv = $("#noteBody"); if (!nbv) return; var pv = $("#notePrev"); if (pv) { pv.innerHTML = mdNote(nbv.value, ($("#noteTitle") || {}).value); clearTimeout(pv._mt); pv._mt = setTimeout(function () { renderMdDiagrams(pv); }, 600); } } }
    else if (id === "noteQ") { noteQ = e.target.value; var pos = e.target.selectionStart; render(); var q = $("#noteQ"); if (q) { q.focus(); q.setSelectionRange(pos, pos); } }
  });
  document.addEventListener("keydown", function (e) {
    if (e.target.id !== "noteBody") return;
    var ta = e.target;
    if (e.key === "Tab") { e.preventDefault(); var st = ta.selectionStart; ta.setRangeText("  ", st, ta.selectionEnd, "end"); saveNoteSoon(); }
    else if (e.key === "Enter") { // continuar listas
      var before = ta.value.slice(0, ta.selectionStart), line = before.slice(before.lastIndexOf("\n") + 1), m = line.match(/^(\s*)([-*] \[[ xX]\] |[-*] |(\d+)[.)] )/);
      if (!m) return;
      e.preventDefault();
      if (line.trim() === m[2].trim()) { ta.setRangeText("", ta.selectionStart - line.length, ta.selectionStart, "end"); }
      else { var nxt = m[3] ? (+m[3] + 1) + ". " : m[2].replace(/\[[xX]\]/, "[ ]"); ta.setRangeText("\n" + m[1] + nxt, ta.selectionStart, ta.selectionEnd, "end"); }
      ta.dispatchEvent(new Event("input", { bubbles: true }));
    }
  });
  document.addEventListener("change", function (e) {
    if (e.target.id === "noteProj" && noteSel) Store.patch(noteSel, { project: e.target.value });
    if (e.target.id === "docFolder" && noteSel) { var fd = e.target.value; Store.patch(noteSel, { folder: fd }); if (fd) openFolders[fd] = 1; folderPath(fd).forEach(function (f) { openFolders[f.id] = 1; }); LS.setItem("es.open", JSON.stringify(openFolders)); route = ""; render(); }
  });
  function newDoc(kind, pre) {
    var base = kind === "notebook" ? { title: "", paper: "lined", pages: [{ s: [] }], project: "", folder: folderSel } : kind === "board" ? { title: "", scene: "", project: "", folder: folderSel } : kind === "diagram" ? { title: "", type: "flow", code: "", project: "", folder: folderSel } : { title: "", body: "", project: "", pinned: false, folder: folderSel };
    var n = Store.put(kind, Object.assign(base, pre || {}));
    if (n.data.folder) { folderPath(n.data.folder).forEach(function (f) { openFolders[f.id] = 1; }); LS.setItem("es.open", JSON.stringify(openFolders)); }
    noteSel = n.id; noteQ = ""; route = ""; if (location.hash !== "#notas") location.hash = "#notas"; else render();
    setTimeout(function () { var t = $("#noteTitle"); if (t && !(pre && pre.title)) t.focus(); }, 60);
    return n;
  }
  function newNote(pre) { return newDoc("note", pre); }
  function folderForm(f, parent) {
    var d = f ? f.data : { name: "", parent: parent || "" };
    openModal("<h2>" + T(f ? "edit_folder" : "new_folder") + "</h2>" + '<label class="f">' + T("name") + '</label><input id="fdName" value="' + esc(d.name) + '" placeholder="' + T("folder_ph") + '">' +
      (f ? "" : '<p class="small muted" style="margin:10px 0 0">' + T("inside") + ": " + (parent ? esc(folderPath(parent).map(function (x) { return x.data.name; }).join(" / ")) : T("root")) + "</p>") +
      foot("del-folder", f && f.id, f ? '<button class="btn ghost" data-action="sub-folder" data-id="' + f.id + '">' + icon("folderplus") + T("subfolder") + "</button>" : "", "save-folder") + '<input type="hidden" id="fdParent" value="' + esc(d.parent || "") + '">');
  }
  // board <-> iframe
  window.addEventListener("message", function (e) {
    if (e.origin !== location.origin || !e.data || e.data.src !== "estudio-board") return;
    var b = noteSel ? Store.get(noteSel) : null, fr = $("#wbFrame"); if (!b || b.kind !== "board" || !fr) return;
    if (e.data.type === "ready") fr.contentWindow.postMessage({ src: "estudio-app", type: "load", scene: b.data.scene || "", theme: document.documentElement.getAttribute("data-theme"), lang: I18N.lang }, location.origin);
    if (e.data.type === "change") { Store.put("board", Object.assign({}, Store.get(b.id).data, { scene: e.data.scene }), b.id); var sv = $("#noteSaved"); if (sv) sv.textContent = T("saved"); }
  });
  views.pizarra = function () { location.replace("#notas"); return views.notas(); };



  // ---- cuadernos a mano (tipo GoodNotes): páginas con papel, lápiz, resaltador y borrador ----
  var INK_W = 820, INK_H = 1160, INK_COLORS = ["#18181b", "#2563eb", "#dc2626", "#16a34a", "#9333ea", "#f59e0b"], PAPERS = ["lined", "grid", "dots", "blank"];
  var Ink = { id: null, pages: null, tool: "pen", color: LS.getItem("es.inkc") || INK_COLORS[0], size: +(LS.getItem("es.inks") || 2), penSeen: false, hist: [], fut: [], timer: null, cur: null };
  function inkSave() {
    clearTimeout(Ink.timer);
    Ink.timer = setTimeout(function () { var n = Store.get(Ink.id); if (n) { Store.patch(Ink.id, { pages: Ink.pages }); var sv = $("#noteSaved"); if (sv) sv.textContent = T("saved"); } }, 700);
  }
  function inkToolbar(d) {
    var tools = [["pen", "pen"], ["hl", "highlighter"], ["eraser", "eraser"]].map(function (t) { return '<button class="ink-t' + (Ink.tool === t[0] ? " on" : "") + '" data-action="ink-tool" data-t="' + t[0] + '" title="' + T("ink_" + t[0]) + '">' + icon(t[1]) + "</button>"; }).join("");
    var cols = INK_COLORS.map(function (c) { return '<button class="ink-c' + (Ink.color === c ? " on" : "") + '" data-action="ink-color" data-c="' + c + '" style="--c:' + c + '"></button>'; }).join("");
    var sizes = [1, 2, 4].map(function (z) { return '<button class="ink-z' + (Ink.size === z ? " on" : "") + '" data-action="ink-size" data-z="' + z + '"><i style="width:' + (z * 2 + 2) + 'px;height:' + (z * 2 + 2) + 'px"></i></button>'; }).join("");
    var paper = '<label class="btn ghost small sel-ic ink-paper" title="' + T("ink_paper") + '">' + icon("grid") + '<select id="inkPaper">' + PAPERS.map(function (p) { return '<option value="' + p + '"' + ((d.paper || "lined") === p ? " selected" : "") + ">" + T("paper_" + p) + "</option>"; }).join("") + "</select></label>";
    return '<div class="ink-bar"><div class="ink-grp">' + tools + '</div><div class="ink-grp">' + cols + '</div><div class="ink-grp">' + sizes + '</div><div class="ink-grp">' +
      '<button class="ink-t" data-action="ink-undo" title="' + T("undo") + '">' + icon("undo") + '</button><button class="ink-t" data-action="ink-redo" title="' + T("redo") + '">' + icon("redo") + "</button></div>" + paper + "</div>";
  }
  function inkMount(n) {
    if (Ink.id !== n.id) { Ink.id = n.id; Ink.pages = JSON.parse(JSON.stringify(n.data.pages && n.data.pages.length ? n.data.pages : [{ s: [] }])); Ink.hist = []; Ink.fut = []; }
    var box = $("#inkPages"); if (!box) return;
    var paper = n.data.paper || "lined";
    box.innerHTML = Ink.pages.map(function (p, i) { return '<div class="ink-page paper-' + paper + '" data-p="' + i + '"><canvas></canvas><span class="ink-pn">' + (i + 1) + "</span>" + (Ink.pages.length > 1 ? '<button class="ink-del" data-action="ink-delpage" data-p="' + i + '" title="' + T("ink_delpage") + '">' + icon("trash") + "</button>" : "") + "</div>"; }).join("") +
      '<button class="btn ink-add" data-action="ink-addpage">' + icon("plus") + T("ink_addpage") + "</button>";
    inkLayout();
  }
  function inkLayout() {
    var box = $("#inkPages"); if (!box) return;
    var w = Math.min(box.clientWidth - 24, INK_W), k = w / INK_W, dpr = Math.min(window.devicePixelRatio || 1, 2);
    $$(".ink-page", box).forEach(function (pg) {
      pg.style.width = w + "px"; pg.style.height = Math.round(INK_H * k) + "px"; pg.style.setProperty("--u", (32 * k) + "px");
      var cv = $("canvas", pg); cv.width = Math.round(w * dpr); cv.height = Math.round(INK_H * k * dpr); cv.style.width = w + "px"; cv.style.height = Math.round(INK_H * k) + "px";
      cv._k = k * dpr; inkDraw(+pg.getAttribute("data-p"));
    });
  }
  function inkStroke(ctx, st, k) {
    var p = st.p; if (!p || p.length < 3) return;
    ctx.save(); ctx.lineCap = st.t === "hl" ? "butt" : "round"; ctx.lineJoin = "round"; ctx.strokeStyle = st.c;
    if (st.t === "hl") { ctx.globalAlpha = 0.32; ctx.lineWidth = st.w * 7 * k; ctx.beginPath(); ctx.moveTo(p[0] * k, p[1] * k); for (var j = 3; j < p.length; j += 3) ctx.lineTo(p[j] * k, p[j + 1] * k); ctx.stroke(); ctx.restore(); return; }
    if (p.length === 3) { ctx.fillStyle = st.c; ctx.beginPath(); ctx.arc(p[0] * k, p[1] * k, st.w * 0.9 * k, 0, 7); ctx.fill(); ctx.restore(); return; }
    for (var i = 3; i < p.length; i += 3) {
      var pr = (p[i + 2] || 5) / 10; ctx.lineWidth = st.w * (0.55 + pr * 0.9) * k;
      var mx0 = i >= 6 ? (p[i - 6] + p[i - 3]) / 2 : p[i - 3], my0 = i >= 6 ? (p[i - 5] + p[i - 2]) / 2 : p[i - 2], mx1 = (p[i - 3] + p[i]) / 2, my1 = (p[i - 2] + p[i + 1]) / 2;
      ctx.beginPath(); ctx.moveTo(mx0 * k, my0 * k); ctx.quadraticCurveTo(p[i - 3] * k, p[i - 2] * k, mx1 * k, my1 * k); ctx.stroke();
    }
    ctx.restore();
  }
  function inkDraw(i, ctx, k) {
    var own = !ctx;
    if (own) { var cv = $('.ink-page[data-p="' + i + '"] canvas'); if (!cv) return; ctx = cv.getContext("2d"); k = cv._k; ctx.clearRect(0, 0, cv.width, cv.height); }
    var ss = (Ink.pages[i] || { s: [] }).s;
    ss.forEach(function (st) { if (st.t === "hl") inkStroke(ctx, st, k); });
    ss.forEach(function (st) { if (st.t !== "hl") inkStroke(ctx, st, k); });
  }
  function inkPoint(e, cv) { var r = cv.getBoundingClientRect(), k = r.width / INK_W; return [Math.round((e.clientX - r.left) / k), Math.round((e.clientY - r.top) / k), Math.round((e.pressure && e.pointerType === "pen" ? e.pressure : 0.5) * 10)]; }
  function segDist(px, py, ax, ay, bx, by) { var dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l)) : 0; return Math.hypot(px - ax - t * dx, py - ay - t * dy); }
  function inkErase(pi, pt) {
    var page = Ink.pages[pi], r = 12 + Ink.size * 3, hit = false;
    for (var j = page.s.length - 1; j >= 0; j--) {
      var p = page.s[j].p;
      for (var q = 0; q < p.length; q += 3) if (segDist(pt[0], pt[1], p[q], p[q + 1], q >= 3 ? p[q - 3] : p[q], q >= 3 ? p[q - 2] : p[q + 1]) < r) { Ink.hist.push({ op: "del", p: pi, i: j, st: page.s[j] }); page.s.splice(j, 1); hit = true; break; }
    }
    if (hit) { Ink.fut = []; inkDraw(pi); inkSave(); }
  }
  document.addEventListener("pointerdown", function (e) {
    var cv = e.target.closest && e.target.closest(".ink-page canvas"); if (!cv || !Ink.pages) return;
    if (e.pointerType === "pen" && !Ink.penSeen) { Ink.penSeen = true; document.body.classList.add("ink-pen"); }
    if (Ink.penSeen && e.pointerType === "touch") return; // palm rejection: with a stylus, fingers scroll
    if (e.button > 0) return;
    e.preventDefault(); cv.setPointerCapture && cv.setPointerCapture(e.pointerId);
    var pi = +cv.parentNode.getAttribute("data-p"), pt = inkPoint(e, cv);
    if (Ink.tool === "eraser") { Ink.cur = { er: true, pi: pi, cv: cv, id: e.pointerId }; inkErase(pi, pt); return; }
    Ink.cur = { pi: pi, cv: cv, id: e.pointerId, st: { t: Ink.tool, c: Ink.tool === "hl" && Ink.color === INK_COLORS[0] ? "#facc15" : Ink.color, w: Ink.size, p: pt.slice() } };
    inkStroke(cv.getContext("2d"), Ink.cur.st, cv._k);
  }, { passive: false });
  document.addEventListener("pointermove", function (e) {
    var c = Ink.cur; if (!c || c.id !== e.pointerId) return;
    e.preventDefault();
    var evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e]; if (!evs.length) evs = [e];
    evs.forEach(function (ev) {
      var pt = inkPoint(ev, c.cv);
      if (c.er) { inkErase(c.pi, pt); return; }
      var p = c.st.p, n = p.length; if (Math.abs(p[n - 3] - pt[0]) + Math.abs(p[n - 2] - pt[1]) < 2) return;
      p.push(pt[0], pt[1], pt[2]);
      if (c.st.t === "hl") { inkDraw(c.pi); inkStroke(c.cv.getContext("2d"), c.st, c.cv._k); }
      else inkStroke(c.cv.getContext("2d"), { t: c.st.t, c: c.st.c, w: c.st.w, p: p.slice(Math.max(0, p.length - 9)) }, c.cv._k);
    });
  }, { passive: false });
  function inkEnd(e) {
    var c = Ink.cur; if (!c || c.id !== e.pointerId) return; Ink.cur = null;
    if (c.er) return;
    Ink.pages[c.pi].s.push(c.st); Ink.hist.push({ op: "add", p: c.pi, st: c.st }); Ink.fut = []; inkDraw(c.pi); inkSave();
  }
  document.addEventListener("pointerup", inkEnd); document.addEventListener("pointercancel", inkEnd);
  window.addEventListener("resize", function () { if ($("#inkPages")) { clearTimeout(Ink.rz); Ink.rz = setTimeout(inkLayout, 150); } });
  function inkUndo(redo) {
    var from = redo ? Ink.fut : Ink.hist, to = redo ? Ink.hist : Ink.fut, h = from.pop(); if (!h) return;
    var page = Ink.pages[h.p]; if (!page) return;
    var add = (h.op === "add") === !!redo;
    if (add) page.s.splice(h.op === "del" ? Math.min(h.i, page.s.length) : page.s.length, 0, h.st); else { var ix = page.s.indexOf(h.st); if (ix >= 0) page.s.splice(ix, 1); }
    to.push(h); inkDraw(h.p); inkSave();
  }
  document.addEventListener("keydown", function (e) {
    if (!$("#inkPages") || !(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== "z" || /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
    e.preventDefault(); inkUndo(e.shiftKey);
  });
  function drawPaper(ctx, paper, k, w, h) {
    ctx.fillStyle = "#fffdf8"; ctx.fillRect(0, 0, w, h); var u = 32 * k;
    ctx.strokeStyle = "rgba(70,110,200,.28)"; ctx.fillStyle = "rgba(70,110,200,.35)"; ctx.lineWidth = Math.max(1, k);
    if (paper === "lined") { for (var y = u * 3; y < h; y += u) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); } ctx.strokeStyle = "rgba(220,60,60,.35)"; ctx.beginPath(); ctx.moveTo(u * 2.5, 0); ctx.lineTo(u * 2.5, h); ctx.stroke(); }
    if (paper === "grid") { for (var gy = u; gy < h; gy += u) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke(); } for (var gx = u; gx < w; gx += u) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke(); } }
    if (paper === "dots") for (var dy = u; dy < h; dy += u) for (var dx = u; dx < w; dx += u) { ctx.beginPath(); ctx.arc(dx, dy, 1.3 * k, 0, 7); ctx.fill(); }
  }
  function inkExport() {
    var n = Store.get(Ink.id); if (!n) return; var w = window.open("", "_blank"); if (!w) { toast(T("dl_popup")); return; }
    var k = 2, imgs = Ink.pages.map(function (p, i) { var cv = document.createElement("canvas"); cv.width = INK_W * k; cv.height = INK_H * k; var ctx = cv.getContext("2d"); drawPaper(ctx, n.data.paper || "lined", k, cv.width, cv.height); inkDraw(i, ctx, k); return cv.toDataURL("image/jpeg", 0.86); });
    w.document.write("<!DOCTYPE html><html><head><meta charset='utf-8'><title>" + esc(fileName(n.data.title)) + "</title><style>@page{size:A4;margin:0}body{margin:0}img{display:block;width:100%;page-break-after:always}</style></head><body>" + imgs.map(function (u) { return "<img src='" + u + "'>"; }).join("") + "</body></html>");
    w.document.close(); setTimeout(function () { w.focus(); w.print(); }, 500);
  }
  function inkAction(a, el) {
    switch (a) {
      case "ink-tool": Ink.tool = el.getAttribute("data-t"); $$(".ink-t[data-t]").forEach(function (b) { b.classList.toggle("on", b === el); }); document.body.classList.toggle("ink-erasing", Ink.tool === "eraser"); return true;
      case "ink-color": Ink.color = el.getAttribute("data-c"); LS.setItem("es.inkc", Ink.color); $$(".ink-c").forEach(function (b) { b.classList.toggle("on", b === el); }); if (Ink.tool === "eraser") $('.ink-t[data-t="pen"]').click(); return true;
      case "ink-size": Ink.size = +el.getAttribute("data-z"); LS.setItem("es.inks", Ink.size); $$(".ink-z").forEach(function (b) { b.classList.toggle("on", b === el); }); return true;
      case "ink-undo": inkUndo(false); return true;
      case "ink-redo": inkUndo(true); return true;
      case "ink-addpage": Ink.pages.push({ s: [] }); inkSave(); var n = Store.get(Ink.id); if (n) { inkMount(n); var pg = $$(".ink-page"); pg[pg.length - 1].scrollIntoView({ behavior: "smooth", block: "start" }); } return true;
      case "ink-delpage": if (!confirmed(el, T("ink_delpage_q"), T("delete"), true)) return true; Ink.pages.splice(+el.getAttribute("data-p"), 1); Ink.hist = []; Ink.fut = []; inkSave(); var n2 = Store.get(Ink.id); if (n2) inkMount(n2); return true;
      case "ink-pdf": inkExport(); return true;
    }
    return false;
  }
  document.addEventListener("change", function (e) {
    if (e.target.id !== "inkPaper" || !Ink.id) return;
    Store.patch(Ink.id, { paper: e.target.value }); $$(".ink-page").forEach(function (p) { p.className = "ink-page paper-" + e.target.value; });
  });

  // ---- diagramas (Mermaid): UML, ER, casos de uso, secuencia... ----
  var DIAGRAMS = {
    er: { ic: "database", code: "erDiagram\n  ESTUDIANTE ||--o{ INSCRIPCION : hace\n  CURSO ||--o{ INSCRIPCION : tiene\n  PROFESOR ||--|{ CURSO : dicta\n  ESTUDIANTE {\n    int id PK\n    string nombre\n    string correo\n  }\n  CURSO {\n    int id PK\n    string nombre\n    int creditos\n  }\n  INSCRIPCION {\n    int estudiante_id FK\n    int curso_id FK\n    date fecha\n  }\n  PROFESOR {\n    int id PK\n    string nombre\n  }" },
    klass: { ic: "boxes", code: "classDiagram\n  class Usuario {\n    +int id\n    +String nombre\n    +login() bool\n  }\n  class Estudiante {\n    +String carrera\n    +inscribir(Curso c)\n  }\n  class Curso {\n    +String codigo\n    +int cupo\n  }\n  Usuario <|-- Estudiante\n  Estudiante \"*\" --> \"*\" Curso : inscribe" },
    usecase: { ic: "users", code: "flowchart LR\n  E([\"🧑 Estudiante\"])\n  P([\"👩‍🏫 Profesor\"])\n  subgraph Sistema de cursos\n    U1((Inscribirse))\n    U2((Ver notas))\n    U3((Subir tarea))\n    U4((Calificar))\n  end\n  E --- U1\n  E --- U2\n  E --- U3\n  P --- U4\n  U3 -. include .-> U1" },
    sequence: { ic: "arrowlr", code: "sequenceDiagram\n  actor U as Usuario\n  participant F as Frontend\n  participant A as API\n  participant DB as Base de datos\n  U->>F: Inicia sesión\n  F->>A: POST /login\n  A->>DB: SELECT usuario\n  DB-->>A: fila\n  A-->>F: 200 + token\n  F-->>U: Panel principal" },
    flow: { ic: "workflow", code: "flowchart TD\n  A[Inicio] --> B{¿Hay tareas?}\n  B -- Sí --> C[Elegir la más urgente]\n  C --> D[Pomodoro 25 min]\n  D --> B\n  B -- No --> E[Descanso]" },
    state: { ic: "circledot", code: "stateDiagram-v2\n  [*] --> Pendiente\n  Pendiente --> EnCurso : empezar\n  EnCurso --> Revision : terminar\n  Revision --> EnCurso : cambios\n  Revision --> Hecho : aprobar\n  Hecho --> [*]" },
    arch: { ic: "server", code: "flowchart LR\n  subgraph Cliente\n    W[Web / PWA]\n    M[Móvil]\n  end\n  subgraph Backend\n    G[API Gateway] --> S1[Servicio de usuarios]\n    G --> S2[Servicio de tareas]\n  end\n  W --> G\n  M --> G\n  S1 --> DB[(PostgreSQL)]\n  S2 --> DB\n  S2 --> Q[[Cola de eventos]]" },
    gantt: { ic: "calendar", code: "gantt\n  title Proyecto final\n  dateFormat YYYY-MM-DD\n  section Diseño\n  Requisitos      :a1, 2026-12-01, 4d\n  Modelo de datos :a2, after a1, 3d\n  section Desarrollo\n  Backend         :b1, after a2, 7d\n  Frontend        :b2, after a2, 8d\n  section Entrega\n  Pruebas y demo  :c1, after b2, 3d" }
  };
  var mermaidP = null, mermaidN = 0;
  function loadMermaid() {
    if (!mermaidP) mermaidP = import("https://cdn.jsdelivr.net/npm/mermaid@11.4.1/dist/mermaid.esm.min.mjs").then(function (m) { return m.default; });
    return mermaidP.then(function (mm) {
      var dark = document.documentElement.getAttribute("data-theme") === "dark";
      mm.initialize({ startOnLoad: false, securityLevel: "strict", theme: dark ? "dark" : "default", fontFamily: "Geist, system-ui, sans-serif", themeVariables: { primaryColor: dark ? "#1d1b2e" : "#efedff", primaryBorderColor: getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#7c6cff", lineColor: dark ? "#8b8b96" : "#52525b" } });
      return mm;
    });
  }
  function renderMermaid(box, code) {
    if (!box) return;
    var my = ++mermaidN; box.setAttribute("data-n", my);
    loadMermaid().then(function (mm) { return mm.render("mmd" + my, code); }).then(function (r) {
      if (box.getAttribute("data-n") == my) { box.innerHTML = r.svg; box.classList.remove("err"); }
    }).catch(function (err) {
      if (box.getAttribute("data-n") == my) { box.classList.add("err"); var m = box.querySelector(".mmd-err") || document.createElement("div"); m.className = "mmd-err"; m.textContent = T("diagram_err") + " " + String((err && err.message) || err).split("\n")[0].slice(0, 160); if (!m.parentNode) box.appendChild(m); }
      var junk = document.getElementById("dmmd" + my); if (junk) junk.remove();
    });
  }
  function renderMdDiagrams(root) { $$('pre[data-lang="mermaid"]', root || document).forEach(function (pre) { var d = document.createElement("div"); d.className = "mmd"; pre.replaceWith(d); renderMermaid(d, pre.textContent); }); }
  var diagTimer = null;
  document.addEventListener("input", function (e) {
    if (e.target.id !== "diagCode") return;
    clearTimeout(diagTimer);
    diagTimer = setTimeout(function () { var n = Store.get(noteSel); if (!n) return; Store.put("diagram", Object.assign({}, n.data, { code: e.target.value }), n.id); var sv = $("#noteSaved"); if (sv) sv.textContent = T("saved"); renderMermaid($("#diagView"), e.target.value); }, 350);
  });
  function newChooser(folder) {
    var eng = (S().mode || "student") === "engineer";
    var dg = Object.keys(DIAGRAMS).map(function (k) { return '<button class="nc-item" data-action="new-diagram" data-t="' + k + '" data-id="' + esc(folder || "") + '">' + icon(DIAGRAMS[k].ic) + "<b>" + T("dg_" + k) + "</b><span>" + T("dgd_" + k) + "</span></button>"; }).join("");
    var basic = '<button class="nc-item" data-action="new-in" data-k="notebook" data-id="' + esc(folder || "") + '">' + icon("notebook") + "<b>" + T("notebook") + "</b><span>" + T("nc_notebook") + '</span></button><button class="nc-item" data-action="new-in" data-k="note" data-id="' + esc(folder || "") + '">' + icon("note") + "<b>" + T("note") + "</b><span>" + T("nc_note") + '</span></button><button class="nc-item" data-action="new-in" data-k="board" data-id="' + esc(folder || "") + '">' + icon("pen") + "<b>" + T("nav_board") + "</b><span>" + T("nc_board") + "</span></button>";
    openModal("<h2>" + T("nc_title") + "</h2>" + (folder ? '<p class="small muted" style="margin:-4px 0 12px">' + icon("folder", "mini") + " " + esc(folderPath(folder).map(function (f) { return f.data.name; }).join(" / ")) + "</p>" : "") +
      (eng ? '<div class="mp-sec">' + T("diagrams") + '</div><div class="nc-grid">' + dg + '</div><div class="mp-sec">' + T("docs") + '</div><div class="nc-grid">' + basic + "</div>"
        : '<div class="nc-grid">' + basic + '</div><div class="mp-sec">' + T("diagrams") + '</div><div class="nc-grid">' + dg + "</div>") +
      '<div class="modal-foot"><span class="spacer"></span><button class="btn" data-action="close-modal">' + T("cancel") + "</button></div>");
  }
  var treeOff = LS.getItem("es.tree") === "off";
  function docFull(on) { document.body.classList.toggle("doc-full", on); var b = $('[data-action="doc-full"]'); if (b) b.innerHTML = icon(on ? "shrink" : "expand"); }
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && document.body.classList.contains("doc-full")) docFull(false); });
  window.addEventListener("hashchange", function () { if (!/^#notas/.test(location.hash)) docFull(false); });
  function fileName(t) { return (t || T("untitled")).replace(/[\\/:*?"<>|]+/g, " ").trim().slice(0, 80) || "nota"; }
  function saveBlob(blob, name) { var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 3000); }
  function exportMd() {
    var n = Store.get(noteSel); if (!n) return;
    var body = n.data.body || "", t = n.data.title || "";
    if (t && !/^\s*#\s/.test(body)) body = "# " + t + "\n\n" + body;
    saveBlob(new Blob([body], { type: "text/markdown;charset=utf-8" }), fileName(t) + ".md");
  }
  // PDF: opens a clean print page with the rendered note; the browser's "Save as PDF" does the rest.
  function exportPdf() {
    var n = Store.get(noteSel); if (!n) return;
    var html = n.kind === "diagram" ? (($("#diagView") || {}).innerHTML || "") : mdNote(n.data.body, n.data.title);
    var w = window.open("", "_blank"); if (!w) { toast(T("dl_popup")); return; }
    var css = "body{font:15px/1.65 Geist,system-ui,sans-serif;color:#18181b;max-width:760px;margin:40px auto;padding:0 28px}h1.doc{font-size:30px;margin:0 0 4px}.meta{color:#71717a;font-size:12px;margin-bottom:22px}" +
      "h1,h2,h3{line-height:1.25}h2{font-size:21px;border-bottom:1px solid #e4e4e7;padding-bottom:6px;margin-top:26px}h3{font-size:17px;color:#5b4bd6}" +
      "table{border-collapse:collapse;width:100%;font-size:13.5px;margin:10px 0}th,td{border:1px solid #e4e4e7;padding:7px 11px;text-align:left;vertical-align:top}th{background:#f4f4f5}" +
      "pre{background:#f4f4f5;border-radius:8px;padding:12px;overflow:auto;font-size:12.5px}code{font-family:'Geist Mono',monospace;background:#f4f4f5;padding:1px 4px;border-radius:4px}pre code{background:none;padding:0}" +
      "blockquote{border-left:3px solid #7c6cff;margin:10px 0;padding:6px 14px;background:#f5f3ff}mark{background:#fef08a}.callout{border:1px solid #d4d4d8;border-radius:10px;padding:10px 14px;margin:10px 0}.callout>b{display:block;font-size:11px;text-transform:uppercase}" +
      ".fc{border:1px solid #e4e4e7;border-radius:10px;padding:10px 14px;margin:8px 0;break-inside:avoid}.fc-q{font-weight:600}.fc-a{margin-top:6px;padding-top:6px;border-top:1px dashed #d4d4d8;color:#3f3f46}.fc-hint{display:none}" +
      "li.todo{list-style:none}li.todo:before{content:'\\2610  '}li.todo.ok:before{content:'\\2611  '}li{margin-left:calc(var(--in,0) * 20px)}.gap{height:8px}svg{max-width:100%;height:auto}@page{margin:16mm}";
    w.document.write("<!DOCTYPE html><html><head><meta charset='utf-8'><title>" + esc(fileName(n.data.title)) + "</title><style>" + css + "</style></head><body><h1 class='doc'>" + esc(n.data.title || T("untitled")) + "</h1><div class='meta'>Estudio · " + esc(fmt(new Date(), { day: "numeric", month: "long", year: "numeric" })) + "</div>" + html + "</body></html>");
    w.document.close(); setTimeout(function () { w.focus(); w.print(); }, 400);
  }
  function downloadSVG() {
    var svg = $("#diagView svg"), n = Store.get(noteSel); if (!svg || !n) return;
    var blob = new Blob([new XMLSerializer().serializeToString(svg)], { type: "image/svg+xml" }), a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = (n.data.title || "diagram").replace(/[^\w\-áéíóúñ ]/gi, "_") + ".svg"; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  }

  // ---- más (móvil) ----
  views.mas = function () {
    var items = [["#proyectos", "board", "nav_projects", "sub_projects"], ["#notas", "folder", "nav_notes", "sub_notes"], ["#habitos", "habits", "nav_habits", "sub_habits"], ["#ajustes", "settings", "nav_settings", "sub_settings"]];
    return pageHead(T("nav_more")) + '<div class="more-mode">' + modeSwitch() + "</div>" + '<div class="more-grid">' + items.map(function (x) { return '<a class="more-item" href="' + x[0] + '">' + icon(x[1]) + "<b>" + T(x[2]) + "</b><span>" + T(x[3]) + "</span></a>"; }).join("") +
      '<button class="more-item" data-action="music-panel">' + icon("music") + "<b>" + T("music") + "</b><span>" + T("all_music") + "</span></button></div>";
  };

  function e_stop(el) { }
  function studyAction(a, el, id) {
    switch (a) {
      case "new-project": projectForm(null); return true;
      case "edit-project": projectForm(Store.get(id)); return true;
      case "pick-project": projSel = id; LS.setItem("es.proj", id); render(); return true;
      case "save-project":
        var pn = $("#pName").value.trim(); if (!pn) { toast(T("t_need_title")); return true; }
        var old = id ? Store.get(id) : null;
        var p = Store.put("project", Object.assign({ order: projects().length }, old ? old.data : {}, { name: pn, desc: $("#pDesc").value.trim(), color: $("#pColor").getAttribute("data-color") }), id || null);
        projSel = p.id; LS.setItem("es.proj", p.id); closeModal(); if (route !== "proyectos") location.hash = "#proyectos"; render(); return true;
      case "del-project":
        if (!confirmed(el, T("t_del_project"), T("delete"), true)) return true;
        projTasks(id).forEach(function (t) { Store.patch(t.id, { project: "" }); });
        Store.remove(id); projSel = ""; closeModal(); render(); return true;
      case "kadd": taskPreset = { project: projSel, status: el.getAttribute("data-st"), due: "" }; taskForm(null); return true;
      case "kmove": moveTask(id, el.getAttribute("data-st")); return true;
      case "proj-notes": noteQ = ""; var pnotes = notes().filter(function (n) { return n.data.project === id; }); if (pnotes.length) { noteSel = pnotes[0].id; route = ""; location.hash = "#notas"; render(); } else newNote({ project: id, title: (projById(id) || { data: {} }).data.name || "" }); return true;
      case "proj-board": var pbs = boards().filter(function (b) { return b.data.project === id; }); if (pbs.length) { noteSel = pbs[0].id; route = ""; location.hash = "#notas"; render(); } else newDoc("board", { title: (projById(id) || { data: {} }).data.name || "", project: id }); return true;
      case "new-note": newNote(); return true;
      case "new-in": closeModal(); e_stop(el); if (el.getAttribute("data-id")) { folderSel = el.getAttribute("data-id"); openFolders[folderSel] = 1; LS.setItem("es.open", JSON.stringify(openFolders)); } newDoc(el.getAttribute("data-k") === "board" ? "board" : el.getAttribute("data-k") === "notebook" ? "notebook" : "note"); return true;
      case "open-doc": noteSel = id; Ink.id = null; route = ""; render(); return true;
      case "close-note": noteSel = ""; route = ""; render(); return true;
      case "toggle-folder": if (openFolders[id] && folderSel === id) delete openFolders[id]; else openFolders[id] = 1; folderSel = id; LS.setItem("es.open", JSON.stringify(openFolders)); route = ""; render(); return true;
      case "tree-bg": folderSel = ""; route = ""; render(); return true;
      case "new-folder": folderForm(null, folderSel); return true;
      case "sub-folder": folderForm(null, id); return true;
      case "folder-menu": folderForm(Store.get(id)); return true;
      case "save-folder":
        var fdn = $("#fdName").value.trim(); if (!fdn) { toast(T("t_need_title")); return true; }
        var ofd = id ? Store.get(id) : null, par = $("#fdParent").value;
        var nf = Store.put("folder", Object.assign({}, ofd ? ofd.data : { parent: par }, { name: fdn }), id || null);
        if (par) openFolders[par] = 1; openFolders[nf.id] = 1; folderSel = nf.id; LS.setItem("es.open", JSON.stringify(openFolders)); closeModal(); route = ""; render(); return true;
      case "del-folder":
        if (!confirmed(el, T("t_del_folder"), T("delete"), true)) return true;
        var dfp = (Store.get(id) || { data: {} }).data.parent || "";
        docs().forEach(function (x) { if (x.data.folder === id) Store.patch(x.id, { folder: dfp }); });
        folders().forEach(function (f) { if (f.data.parent === id) Store.patch(f.id, { parent: dfp }); });
        Store.remove(id); folderSel = dfp; closeModal(); route = ""; render(); return true;
      case "note-mode": noteMode = el.getAttribute("data-m"); LS.setItem("es.nmode", noteMode); var ne = $(".n-editor"); if (ne) { ne.className = ne.className.replace(/mode-\w+/, "mode-" + noteMode); $$(".seg.mini button", ne).forEach(function (b) { b.classList.toggle("on", b === el); }); } return true;
      case "fc-flip": el.classList.toggle("open"); return true;
      case "md-check":
        var mb = $("#noteBody"), ln = +el.getAttribute("data-ln"); if (!mb) return true;
        var ls = mb.value.split("\n"); ls[ln] = /\[ \]/.test(ls[ln]) ? ls[ln].replace("[ ]", "[x]") : ls[ln].replace(/\[[xX]\]/, "[ ]"); mb.value = ls.join("\n"); mb.dispatchEvent(new Event("input", { bubbles: true })); return true;
      case "pin-note": var nn = Store.get(noteSel); Store.patch(noteSel, { pinned: !nn.data.pinned }); route = ""; render(); return true;
      case "del-note": if (confirmed(el, T("t_del_note"), T("delete"), true)) { Store.remove(noteSel); noteSel = ""; route = ""; render(); } return true;
      case "new-board": newDoc("board"); return true;
      case "new-pick": newChooser(el.getAttribute("data-id") || folderSel); return true;
      case "new-diagram": closeModal(); var nf2 = el.getAttribute("data-id"); if (nf2) folderSel = nf2; var dt = el.getAttribute("data-t"); newDoc("diagram", { title: T("dg_" + dt), type: dt, code: DIAGRAMS[dt].code }); return true;
      case "dl-svg": downloadSVG(); return true;
      case "dl-md": exportMd(); return true;
      case "tree-toggle": treeOff = !treeOff; LS.setItem("es.tree", treeOff ? "off" : ""); var nt = $(".notes"); if (nt) nt.classList.toggle("tree-off", treeOff); return true;
      case "doc-full": docFull(!document.body.classList.contains("doc-full")); return true;
      case "dl-pdf": exportPdf(); return true;
      case "close-modal": closeModal(); return true;
    }
    return false;
  }


  // ===================== Bit con IA =====================
  // El chat se guarda en este dispositivo. Los mensajes van a la función "bit" de Supabase, que llama al modelo.
  var Chat = { msgs: JSON.parse(LS.getItem("es.chat") || "[]"), busy: false, file: null, open: false };
  function chatSave() { if (Chat.msgs.length > 80) Chat.msgs = Chat.msgs.slice(firstUserText(Chat.msgs.length - 60)); LS.setItem("es.chat", JSON.stringify(Chat.msgs)); }
  function firstUserText(from) { for (var i = Math.max(0, from); i < Chat.msgs.length; i++) { var m = Chat.msgs[i]; if (m.role === "user" && !(Array.isArray(m.content) && m.content[0] && m.content[0].type === "tool_result")) return i; } return 0; }
  var AI_NAMES = { groq: "Groq", gemini: "Gemini", claude: "Claude Haiku" };
  function aiProvider() { return "groq"; }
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
        openFolders[fid] = 1; LS.setItem("es.open", JSON.stringify(openFolders));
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
        Store.patch(un.id, uc); if (noteSel === un.id && route === "notas") render();
        return { ok: true, msg: "updated", card: { ic: "pen", t: T("bit_updated"), s: docTitle(Store.get(un.id)), doc: un.id } };
    }
    return { ok: false, msg: "unknown tool" };
  }
  // --- red ---
  function bitCall() {
    return Sync.refresh().then(function () {
      return fetch(CFG.supabaseUrl + "/functions/v1/bit", { method: "POST", headers: { apikey: CFG.supabaseKey, Authorization: "Bearer " + Sync.session.access_token, "Content-Type": "application/json" }, body: JSON.stringify({ provider: aiProvider(), messages: Chat.msgs.filter(function (m) { return !m.local; }).map(function (m) { return { role: m.role, content: m.content }; }) }) });
    }).then(function (r) { return r.json().then(function (j) { j._status = r.status; return j; }); });
  }
  function bitError(j) {
    var e = (j && j.error) || "net";
    var k = e === "missing_key" ? "bit_err_key" : e === "bad_key" ? "bit_err_badkey" : e === "rate_limited" ? "bit_err_rate" : e === "unauthorized" ? "bit_err_auth" : e === "too_long" ? "bit_err_long" : (j && j._status === 404) ? "bit_err_deploy" : "bit_err";
    Chat.msgs.push({ role: "assistant", local: true, content: [{ type: "text", text: T(k, { p: { groq: "GROQ_API_KEY", gemini: "GEMINI_API_KEY", claude: "ANTHROPIC_API_KEY" }[aiProvider()] }) }] });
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
        else if (typeof m.show === "string") out.push('<div class="bm me">' + (m.fileName ? '<div class="bm-file">' + icon("note") + esc(m.fileName) + "</div>" : "") + (m.show ? esc(m.show).replace(/\n/g, "<br>") : "") + "</div>");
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
    readFile(file).then(function (txt) { txt = String(txt || "").trim(); if (!txt) { toast(T("bit_no_text"), 3500); return; } var lim = aiProvider() === "groq" ? 14000 : 150000; if (txt.length > lim) toast(T("bit_cut"), 4000); Chat.file = { name: file.name, text: txt.slice(0, lim) }; drawChat(); }).catch(function () { toast(T("bit_no_text"), 3500); });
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
        var n = Store.get(noteSel); if (!n) return true;
        toggleChat(true); Chat.file = { name: (n.data.title || T("untitled")) + ".md", text: n.data.body || "" }; drawChat(); return true;
      case "ai-swap": var ord = ["groq", "gemini", "claude"]; LS.setItem("es.ai", ord[(ord.indexOf(aiProvider()) + 1) % 3]); drawChat(); toast(AI_NAMES[aiProvider()] + " ✓"); return true;
      case "set-ai": LS.setItem("es.ai", el.getAttribute("data-p")); render(); drawChat(); return true;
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
      ["act", "notebook", T("notebook"), "files", function () { newDoc("notebook"); }],
      ["act", "note", T("new_note"), "files", function () { newDoc("note"); }],
      ["act", "workflow", T("diagrams"), "files", function () { location.hash = "#notas"; setTimeout(function () { newChooser(folderSel); }, 80); }],
      ["act", "board", T("new_project"), "projects", function () { projectForm(null); }],
      ["act", "calendar", T("new_event"), "calendar", function () { eventForm(null); }],
      ["act", "sparkle", T("cmd_ask_bit"), "all", function () { toggleChat(true); }],
      ["act", "focus", T("nav_focus"), "all", function () { location.hash = "#foco"; }],
      ["act", "settings", T("nav_settings"), "all", function () { location.hash = "#ajustes"; }]
    ];
    acts.forEach(function (a) { out.push({ g: "act", ic: a[1], t: a[2], f: a[3], run: a[4], badge: T("cmd_action") }); });
    tasks().forEach(function (t) { out.push({ g: "tasks", ic: t.data.done ? "check" : "tasks", t: t.data.title, sub: [t.data.subject, t.data.due ? relDay(t.data.due) : ""].filter(Boolean).join(" · "), f: "tasks", done: t.data.done, badge: T("nav_tasks"), run: function () { location.hash = "#tareas"; setTimeout(function () { taskForm(Store.get(t.id)); }, 60); } }); });
    docs().forEach(function (x) { var fp = folderPath(x.data.folder).map(function (f) { return f.data.name; }).join(" / "); out.push({ g: "files", ic: docIcon(x), t: docTitle(x), sub: fp, body: x.data.body || x.data.code || "", f: "files", badge: x.kind === "notebook" ? T("notebook") : x.kind === "diagram" ? T("cmd_diagram") : x.kind === "board" ? T("nav_board") : T("note"), run: function () { noteSel = x.id; Ink.id = null; route = ""; if (location.hash !== "#notas") location.hash = "#notas"; else render(); } }); });
    folders().forEach(function (f) { out.push({ g: "files", ic: "folder", t: f.data.name, sub: folderPath(f.data.parent).map(function (p) { return p.data.name; }).join(" / "), f: "files", badge: T("cmd_folder"), run: function () { folderSel = f.id; folderPath(f.id).forEach(function (p) { openFolders[p.id] = 1; }); noteSel = ""; route = ""; if (location.hash !== "#notas") location.hash = "#notas"; else render(); } }); });
    projects().forEach(function (p) { out.push({ g: "projects", ic: "board", t: p.data.name, sub: p.data.desc || "", f: "projects", badge: T("nav_projects"), run: function () { projSel = p.id; LS.setItem("es.proj", p.id); route = ""; if (location.hash !== "#proyectos") location.hash = "#proyectos"; else render(); } }); });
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
      case "ck-newnote": var title = Cmd.q.trim(); cmdOpen(false); newDoc("note", title ? { title: title } : null); return true;
    }
    return false;
  }

  // ===================== eventos =====================
  function pickSeg(el) { $$("button", el.parentNode).forEach(function (b) { b.classList.toggle("on", b === el); }); }
  document.addEventListener("submit", function (e) { if (e.target.id === "authForm") { e.preventDefault(); doAuth(); } });
  document.addEventListener("click", function (e) {
    unlockAudio();
    if (panelOn && !e.target.closest("#musicPanel") && !e.target.closest('[data-action="music-panel"]')) togglePanel(false);
    var el = e.target.closest("[data-action]"); if (!el) return;
    var a = el.getAttribute("data-action"), id = el.getAttribute("data-id");
    if (a === "aod-exit") { aodExit(); return; }
    if (el.tagName === "SELECT" || (el.tagName === "INPUT" && el.type === "file") || a === "vol") return;
    if (el.tagName === "A" && !el.getAttribute("href")) e.preventDefault();
    if (studyAction(a, el, id) || bitAction(a, el) || inkAction(a, el) || cmdAction(a, el)) return;
    switch (a) {
      // cuenta
      case "auth-mode": renderAuth(el.getAttribute("data-m")); break;
      case "pw-toggle": var pi = $("#authPw"); pi.type = pi.type === "password" ? "text" : "password"; el.textContent = T(pi.type === "password" ? "show" : "hide"); break;
      case "forgot":
        var fe = ($("#authEmail").value || "").trim(); if (!fe) { toast(T("need_email")); $("#authEmail").focus(); return; }
        Sync.recover(fe).then(function () { renderAuth("in", { t: T("check_email"), b: T("reset_sent") }); }).catch(function (err) { toast(err.message, 4500); }); break;
      case "guest": LS.setItem("es.guest", "1"); showApp(); break;
      case "show-auth": LS.removeItem("es.guest"); showAuth("in"); break;
      case "save-pw":
        var np = $("#npw").value; if (np.length < 8) { toast(T("t_cred")); return; }
        Sync.setPassword(np).then(function () { closeModal(); toast(T("pw_changed")); }).catch(function (err) { toast(err.message, 4500); }); break;
      case "logout":
        if (!confirmed(el, T("t_logout"), T("logout"), false)) return;
        Sync.run().then(function () { Sync.signOut(); Store.clear(); Timer.st = { mode: "focus", running: false, endAt: 0, left: 0, count: 0, taskId: "" }; showAuth("in"); }); break;
      // generales
      case "aod": aodEnter(); break;
      case "fullscreen": toggleFullscreen(); break;
      case "lofi": musicToggle(); break;
      case "music-panel": togglePanel(); break;
      case "m-play": musicToggle(); break;
      case "m-prev": musicStep(-1); break;
      case "m-next": musicStep(1); break;
      case "m-track": if (radioIdx >= 0) stopRadio(); Lofi.setTrack(+el.getAttribute("data-i")); if (!Lofi.playing) Lofi.play(); saveMusic(); musicUI(); break;
      case "m-radio": playRadio(+el.getAttribute("data-i")); break;
      case "rain": Lofi.setRain(!Lofi.rain); musicUI(); break;
      case "radio": stopRadio(); break;
      case "radio-big": radioBig(); break;
      case "tip-x": LS.setItem("es.tip." + el.getAttribute("data-k"), "1"); var tp = el.closest(".tip"); if (tp) tp.remove(); break;
      case "lang": I18N.set(el.getAttribute("data-l")); if (appOn) { setS({ lang: I18N.lang }); Sync.setLang(I18N.lang); chrome(); render(); } else renderAuth(authMode); break;
      case "theme": LS.setItem("es.theme", el.getAttribute("data-t")); applyTheme(); render(); break;
      case "set-sec": setSec = el.getAttribute("data-s"); LS.setItem("es.setsec", setSec); render(); break;
      case "set-mode": setS({ mode: el.getAttribute("data-m") }); applyMode(); render(); toast(T("mode_set", { m: T("mode_" + el.getAttribute("data-m")) })); break;
      case "set-bg": LS.setItem("es.bg", el.getAttribute("data-b")); applyBg(); render(); break;
      case "set-accent": LS.setItem("es.accent", el.getAttribute("data-a")); applyBg(); render(); break;
      case "start": Timer.start(); break;
      case "pause": Timer.pause(); break;
      case "reset": Timer.reset(); break;
      case "skip": Timer.skip(); break;
      case "mode": Timer.setMode(el.getAttribute("data-m")); break;
      case "filter": taskFilter = el.getAttribute("data-f"); render(); break;
      case "new-task": taskForm(null); break;
      case "edit-task": e.stopPropagation(); taskForm(Store.get(id)); break;
      case "toggle-task": var t = Store.get(id), dn = !t.data.done; Store.patch(id, { done: dn, status: dn ? "done" : "todo", doneAt: dn ? new Date().toISOString() : "" }); if (dn) { celebrate(); chime("break"); } render(); break;
      case "focus-task": Timer.st.taskId = id; Timer.setMode("focus"); location.hash = "#foco"; break;
      case "prio": pickSeg(el); break;
      case "color": el.parentNode.setAttribute("data-color", el.getAttribute("data-c")); pickSeg(el); break;
      case "icon": $("#hIcon").setAttribute("data-icon", el.getAttribute("data-i")); pickSeg(el); break;
      case "close": closeModal(); break;
      case "save-task":
        var ttl = $("#fTitle").value.trim(); if (!ttl) { toast(T("t_need_title")); return; }
        var pb = $("#fPrio .on"), old = id ? Store.get(id) : null;
        var fst = $("#fStatus") ? $("#fStatus").value : "todo", wasDone = old && old.data.done;
        Store.put("task", Object.assign({}, old ? old.data : { done: false }, { title: ttl, subject: $("#fSub").value.trim(), due: $("#fDue").value, time: $("#fTime").value, prio: pb ? +pb.getAttribute("data-p") : 2, notes: $("#fNotes").value, project: $("#fProj") ? $("#fProj").value : "", status: fst, done: fst === "done", doneAt: fst === "done" ? (wasDone ? old.data.doneAt : new Date().toISOString()) : "" }), id || null);
        closeModal(); render(); toast(T("t_task_saved")); break;
      case "del-task": if (confirmed(el, T("t_del_task"), T("delete"), true)) { Store.remove(id); closeModal(); render(); } break;
      case "new-class": classForm(null); break;
      case "edit-class": e.stopPropagation(); classForm(Store.get(id)); break;
      case "save-class":
        var nm = $("#cName").value.trim(); if (!nm) { toast(T("t_need_subject")); return; }
        if (toMin($("#cEnd").value) <= toMin($("#cStart").value)) { toast(T("t_end_after")); return; }
        Store.put("class", { name: nm, day: +$("#cDay").value, start: $("#cStart").value, end: $("#cEnd").value, room: $("#cRoom").value.trim(), teacher: $("#cTeacher").value.trim(), color: $("#cColor").getAttribute("data-color") }, id || null);
        closeModal(); render(); toast(T("t_class_saved")); break;
      case "del-class": if (confirmed(el, T("t_del_class"), T("delete"), true)) { Store.remove(id); closeModal(); render(); } break;
      case "new-event":
        var k0 = el.getAttribute("data-k");
        eventForm(null, k0 ? { date: k0, start: el.getAttribute("data-s"), end: el.getAttribute("data-e") } : { date: calAnchor > dkey() ? calAnchor : dkey() }); break;
      case "edit-event": e.stopPropagation(); eventForm(Store.get(id)); break;
      case "save-event":
        var et = $("#eTitle").value.trim(); if (!et) { toast(T("t_need_block")); return; }
        if (toMin($("#eEnd").value) <= toMin($("#eStart").value)) { toast(T("t_end_after")); return; }
        var ty = $("#eType .on");
        Store.put("event", { title: et, type: ty ? ty.getAttribute("data-p") : "study", date: $("#eDate").value, start: $("#eStart").value, end: $("#eEnd").value, color: $("#eColor").getAttribute("data-color"), notes: $("#eNotes").value, link: ($("#eLink").value || "").trim() }, id || null);
        closeModal(); render(); toast(T("t_block_saved")); break;
      case "del-event": if (confirmed(el, T("t_del_block"), T("delete"), true)) { Store.remove(id); closeModal(); render(); } break;
      case "cal-slot":
        if (e.target !== el && !e.target.classList.contains("cal-free")) return;
        var r = el.getBoundingClientRect(), m = S().dayFrom * 60 + (e.clientY - r.top) / HOUR * 60, st0 = Math.floor(m / 30) * 30;
        eventForm(null, { date: el.getAttribute("data-k"), start: fromMin(st0), end: fromMin(Math.min(st0 + 60, 1439)) }); break;
      case "cal-day": calAnchor = el.getAttribute("data-k"); calView = "1"; LS.setItem("es.calView", calView); render(); break;
      case "cal-view": calView = el.getAttribute("data-v"); LS.setItem("es.calView", calView); render(); break;
      case "cal-today": calAnchor = dkey(); calScrolled = false; render(); break;
      case "cal-prev": case "cal-next":
        var step = (calView === "7" ? 7 : +calView) * (a === "cal-prev" ? -1 : 1); calAnchor = dkey(addDays(parseDay(calAnchor), step)); render(); break;
      case "ics": if (!classes().length && !events().length && !tasksOpen().length) toast(T("t_add_classes")); else exportICS(); break;
      case "new-habit": habitForm(null); break;
      case "edit-habit": habitForm(Store.get(id)); break;
      case "save-habit":
        var hn = $("#hName").value.trim(); if (!hn) { toast(T("t_need_habit")); return; }
        var oh = id ? Store.get(id) : null;
        Store.put("habit", Object.assign({ log: {}, order: habits().length }, oh ? oh.data : {}, { name: hn, icon: $("#hIcon").getAttribute("data-icon") }), id || null);
        closeModal(); render(); break;
      case "del-habit": if (confirmed(el, T("t_del_habit"), T("delete"), true)) { Store.remove(id); closeModal(); render(); } break;
      case "habit-day":
        var h = Store.get(id), log = Object.assign({}, h.data.log), k = el.getAttribute("data-k");
        if (log[k]) delete log[k]; else { log[k] = true; celebrate(); }
        Store.patch(id, { log: log }); render(); break;
      case "sync-now": Sync.run().then(function () { toast(T("t_synced")); }); break;
      case "notif": if ("Notification" in window) Notification.requestPermission().then(function (p) { toast(p === "granted" ? T("t_notif_on") : T("t_notif_off")); }); else toast(T("t_notif_na")); break;
      case "export": download("estudio-backup-" + dkey() + ".json", JSON.stringify(Store.items), "application/json"); break;
    }
  });
  document.addEventListener("change", function (e) {
    var el = e.target;
    if (el.getAttribute("data-action") === "pick-task") { Timer.st.taskId = el.value; Timer.save(); render(); return; }
    if (el.getAttribute("data-action") === "import" && el.files[0]) {
      var rd = new FileReader();
      rd.onload = function () {
        try {
          var data = JSON.parse(rd.result), n = 0;
          Object.keys(data).forEach(function (k) { var x = data[k]; if (x && x.id && x.kind) { var cur = Store.items[x.id]; if (cur && cur.kind === "task" && cur.data.done) { x.data.done = true; x.data.doneAt = cur.data.doneAt; } Store.items[x.id] = x; Store.dirty[x.id] = 1; n++; } });
          Store.save(); Sync.soon(); render(); toast(T("t_imported", { n: n }));
        } catch (err) { toast(T("t_bad_file")); }
      };
      rd.readAsText(el.files[0]); return;
    }
    var k = el.getAttribute("data-set"); if (!k) return;
    var v = el.type === "checkbox" ? el.checked : el.getAttribute("data-num") ? +el.value : el.type === "number" ? Math.max(1, Math.min(180, parseInt(el.value, 10) || DEFAULTS[k])) : el.value.trim();
    var ch = {}; ch[k] = v; setS(ch);
    if (!Timer.st.running && ["focus", "short", "long"].indexOf(k) >= 0) { Timer.st.left = 0; Timer.save(); }
    if (k === "name") chrome();
    toast(T("t_saved"), 1200);
  });
  document.addEventListener("input", function (e) { if (e.target.getAttribute("data-action") === "vol") setVol(+e.target.value); });
  $("#modal").addEventListener("click", function (e) { if (e.target.id === "modal") closeModal(); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { if (aodOn) aodExit(); else closeModal(); }
    if (!appOn || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    if (e.key === " " && route === "foco") { e.preventDefault(); Timer.st.running ? Timer.pause() : Timer.start(); }
    if (aodOn && (e.key === "r" || e.key === "R")) aodExit();
    if (e.key === "m" || e.key === "M") musicToggle();
  });
  window.addEventListener("hashchange", render);
  document.addEventListener("visibilitychange", function () { if (!document.hidden && appOn) { Timer.tick(); Sync.run(); if (aodOn) requestWake(); render(); } });
  window.addEventListener("online", function () { Sync.run(); });

  var lastMin = -1;
  setInterval(function () {
    var ac = document.getElementById("authClock"); if (ac) ac.textContent = hm(new Date());
    if (!appOn) return;
    Timer.tick(); clock();
    var m = new Date().getMinutes();
    if (m !== lastMin) { lastMin = m; checkReminders(); refreshBots(); applyBg(); if (aodOn) aodShift(); }
  }, 500);
  setInterval(function () { Sync.run(); }, 60000);
  if ("serviceWorker" in navigator && location.protocol !== "file:") navigator.serviceWorker.register("sw.js").catch(function (e) { console.warn("sw", e); });

  // ===================== arranque =====================
  applyTheme();
  try { welcomeOnce(); } catch (e) { console.warn("welcome", e); }
  readAuthRedirect().then(function (type) {
    if (Sync.session || LS.getItem("es.guest")) {
      showApp();
      if (type === "recovery") newPasswordForm();
      else if (type === "signup" || type === "magiclink") toast(T("confirmed"), 3500);
    } else showAuth("in");
  });
})();
