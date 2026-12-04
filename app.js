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
  function applyTheme() {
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
      this.session = { access_token: j.access_token, refresh_token: j.refresh_token, expires_at: Date.now() + (j.expires_in || 3600) * 1000, user: { id: j.user.id, email: j.user.email, name: (j.user.user_metadata || {}).name || "" } };
      LS.setItem("es.session", JSON.stringify(this.session));
    },
    signUp: function (email, pw, name) {
      var self = this;
      return this.auth("signup?redirect_to=" + encodeURIComponent(HOME_URL), { email: email, password: pw, data: { name: name || "" } })
        .then(function (j) { if (j.access_token) { self.keep(j); return "in"; } return "confirm"; });
    },
    signIn: function (email, pw) { var self = this; return this.auth("token?grant_type=password", { email: email, password: pw }).then(function (j) { self.keep(j); self.lastPull = "1970-01-01T00:00:00Z"; return self.run(); }); },
    recover: function (email) { return this.auth("recover?redirect_to=" + encodeURIComponent(HOME_URL), { email: email }); },
    setPassword: function (pw) { return this.auth("user", { password: pw }, "PUT"); },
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
    soon: function () { var self = this; clearTimeout(this.timer); this.timer = setTimeout(function () { self.run(); }, 1500); },
    run: function () {
      var self = this;
      if (!this.session || !CFG.supabaseUrl || this.busy || !navigator.onLine) return Promise.resolve();
      this.busy = true; this.setDot("busy");
      var uidv = this.session.user.id;
      return this.refresh().then(function () {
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
  function botLine() {
    var h = new Date().getHours(), name = userName() ? ", " + userName() : "";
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
      '<label class="f" for="authPw">' + T("password") + '</label><div class="pw-wrap input-ic">' + icon("lock") + '<input id="authPw" type="password" autocomplete="' + (up ? "new-password" : "current-password") + '"><button type="button" data-action="pw-toggle">' + T("show") + "</button></div>" +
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
    if (!/^\S+@\S+\.\S+$/.test(em) || pw.length < 6) { toast(T("t_cred")); return; }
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
    openModal("<h2>" + T("new_pw_t") + '</h2><label class="f">' + T("password") + '</label><input id="npw" type="password" autocomplete="new-password">' +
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
  function emptyBox(ic, txt) { return '<div class="empty">' + icon(ic) + txt + "</div>"; }

  views.inicio = function () {
    var now = new Date(), s = S(), p = pomosToday(), hb = habits(), wk = tasksThisWeek(), late = tasksLate().length;
    var weekMin = 0; for (var i = 0; i < 7; i++) weekMin += minutesOn(dkey(addDays(weekStart(dkey()), i)));
    var name = userName();
    var head = pageHead(esc(greeting() + (name ? ", " + name : "")),
      esc(cap(longDate(now))) + (s.quotes ? '<span class="quote"> · “' + esc(quote()) + "”</span>" : ""),
      '<button class="btn" data-action="aod">' + icon("clock") + T("tile_clock") + '</button><button class="btn primary" data-action="new-task">' + icon("plus") + T("tile_task") + "</button>");
    var kpis = '<div class="kpis">' +
      '<a class="kpi" href="#foco"><div class="kpi-top">' + T("kpi_focus") + icon("target") + "</div><b>" + p + "<small> / " + s.goal + '</small></b><div class="bar"><i style="width:' + Math.min(100, Math.round(p / s.goal * 100)) + '%"></i></div></a>' +
      '<div class="kpi"><div class="kpi-top">' + T("kpi_min") + icon("clock") + "</div><b>" + minutesOn(dkey()) + '</b><div class="kpi-foot">' + T("week_total", { t: dur(weekMin) }) + "</div></div>" +
      '<div class="kpi"><div class="kpi-top">' + T("kpi_streak") + icon("habits") + "</div><b>" + (studyStreak() === 1 ? T("day_1") : T("days_n", { n: studyStreak() })) + '</b><div class="kpi-foot">' + T("streak_d") + "</div></div>" +
      '<a class="kpi" href="#tareas"><div class="kpi-top">' + T("kpi_week") + icon("flag") + "</div><b>" + wk.length + '</b><div class="kpi-foot" style="' + (late ? "color:var(--bad)" : "") + '">' + (late ? T("overdue_x", { n: late }) : T("all_clear")) + "</div></a></div>";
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
    var bit = '<div class="card">' + cardHead(T("assistant")) + '<div class="assistant">' + botSVG(currentBotState()) + '<div class="msg">' + botLine() + "</div></div></div>";
    var hdone = hb.filter(function (h) { return (h.data.log || {})[k]; }).length;
    var hab = '<div class="card">' + cardHead(T("habits_today"), '<span class="chip">' + hdone + "/" + hb.length + "</span>") +
      (hb.length ? hb.map(function (h) {
        var on = (h.data.log || {})[k];
        return '<div class="hab-row"><button class="check ' + (on ? "on" : "") + '" data-action="habit-day" data-id="' + h.id + '" data-k="' + k + '">' + icon("check") + '</button><span class="nm">' + esc(h.data.icon || "") + " " + esc(h.data.name) + '</span><span class="small muted">' + streak(h) + "d</span></div>";
      }).join("") : emptyBox("habits", '<a href="#habitos">' + T("habits_empty") + "</a>")) + "</div>";
    return head + kpis + '<div class="dash"><div class="stack">' + sched + upcoming + '</div><div class="stack">' + focus + bit + hab + activity() + "</div></div>";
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
      '<linearGradient id="g1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7c6cff"/><stop offset=".6" stop-color="#a78bfa"/><stop offset="1" stop-color="#f0abfc"/></linearGradient>' +
      '<linearGradient id="g2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#22c55e"/><stop offset="1" stop-color="#38bdf8"/></linearGradient></defs>' +
      '<circle class="track" cx="150" cy="150" r="140" fill="none" stroke-width="8"/>' +
      '<circle class="prog" id="ringProg" cx="150" cy="150" r="140" fill="none" stroke-width="8" stroke-dasharray="' + C + '" stroke-dashoffset="' + (C * (1 - frac)) + '"/></svg>' +
      '<div class="ring-center"><div class="ring-time" id="ringTime">' + mmss(left) + '</div><div class="ring-label">' + label + '</div><div class="dots">' + dots + "</div></div></div>" +
      '<div class="ctrls"><button class="btn icon-only lg" data-action="reset" title="Reset">' + icon("reset") + "</button>" +
      (st.running ? '<button class="btn lg" data-action="pause">' + icon("pause") + T("pause") + "</button>" : '<button class="btn primary lg" data-action="start">' + icon("play") + (left < total ? T("resume") : T("start")) + "</button>") +
      '<button class="btn icon-only lg" data-action="skip" title="Skip">' + icon("skip") + "</button></div></div>";
    var side = '<div class="stack"><div class="card">' + cardHead(T("working_on")) + '<select data-action="pick-task"><option value="">' + T("no_task") + "</option>" + opts + "</select>" +
      '<div class="row" style="margin-top:14px"><span class="small muted">' + T("today_stats", { p: pomosToday(), m: minutesOn(dkey()) }) + "</span></div></div>" +
      '<div class="card">' + cardHead(T("music"), '<span class="eq' + (Lofi.playing ? " on" : "") + '" id="eq"><i></i><i></i><i></i><i></i></span>') +
      '<div class="row wrap"><button id="btnLofi" class="btn ' + (Lofi.playing ? "" : "primary") + '" data-action="lofi">' + (Lofi.playing ? icon("pause") + T("lofi_pause") : icon("play") + T("lofi_play")) + "</button>" +
      '<button id="btnRain" class="btn ghost' + (Lofi.rain ? " on" : "") + '" data-action="rain">' + icon("rain") + T("rain") + '</button><button class="btn ghost" data-action="radio">' + icon("radio") + T("radio") + "</button></div>" +
      '<div class="row" style="margin-top:14px"><span class="small muted">' + T("vol") + '</span><input type="range" min="0" max="1" step="0.05" value="' + Lofi.volume + '" data-action="vol" style="flex:1"></div>' +
      '<p class="small muted" style="margin:10px 0 0">' + T("lofi_note") + "</p></div>" +
      '<div class="card">' + cardHead(T("clock_set")) + '<p class="small muted" style="margin:0 0 12px">' + T("clock_d") + '</p><button class="btn block" data-action="aod">' + icon("clock") + T("clock_screen") + "</button></div></div>";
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
          "<b>" + (b.kind === "event" ? icon("pin", "mini") : "") + esc(b.title) + "</b><span>" + fromMin(b.s) + "–" + fromMin(b.e) + (b.sub ? " · " + esc(b.sub) : "") + "</span></div>";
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
      '<p class="small muted" style="margin:10px 4px 16px">' + T("cal_hint") + "</p>" +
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

  views.ajustes = function () {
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
      row(T("theme"), T("theme_d"), segs([["system", T("theme_system")], ["light", T("theme_light")], ["dark", T("theme_dark")]], theme(), "theme", "t"), true) + "</div>" +
      '<div class="card set-card">' + cardHead(T("profile")) + row(T("s_name"), T("name_d"), '<input data-set="name" maxlength="40" value="' + esc(s.name) + '">') + "</div>" +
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
      '<p class="small muted" style="text-align:center">Estudio v5</p></div>';
  };

  // ===================== formularios =====================
  function openModal(html) { $("#modalCard").innerHTML = html; $("#modal").classList.remove("hidden"); var f = $("#modalCard input"); if (f && window.innerWidth > 900) f.focus(); }
  function closeModal() { $("#modal").classList.add("hidden"); $("#modalCard").innerHTML = ""; }
  function foot(delAction, id, extra, saveAction) {
    return '<div class="modal-foot">' + (id ? '<button class="btn ghost danger" data-action="' + delAction + '" data-id="' + id + '">' + T("delete") + "</button>" : "") +
      '<span class="spacer"></span>' + (extra || "") + '<button class="btn ghost" data-action="close">' + T("cancel") + '</button><button class="btn primary" data-action="' + saveAction + '" data-id="' + (id || "") + '">' + T("save") + "</button></div>";
  }
  function taskForm(t) {
    var d = t ? t.data : { title: "", subject: "", due: dkey(), time: "", prio: 2, notes: "" };
    var subs = {}; tasks().forEach(function (x) { if (x.data.subject) subs[x.data.subject] = 1; }); classes().forEach(function (c) { subs[c.data.name] = 1; });
    openModal("<h2>" + T(t ? "edit_task" : "new_task") + "</h2>" +
      '<label class="f">' + T("what") + '</label><input id="fTitle" value="' + esc(d.title) + '" placeholder="' + T("what_ph") + '">' +
      '<label class="f">' + T("subject") + '</label><input id="fSub" list="subList" value="' + esc(d.subject) + '"><datalist id="subList">' + Object.keys(subs).map(function (s) { return '<option value="' + esc(s) + '">'; }).join("") + "</datalist>" +
      '<div class="grid g2" style="gap:12px"><div><label class="f">' + T("due_date") + '</label><input id="fDue" type="date" value="' + esc(d.due || "") + '"></div><div><label class="f">' + T("time") + '</label><input id="fTime" type="time" value="' + esc(d.time || "") + '"></div></div>' +
      '<label class="f">' + T("priority") + '</label><div class="seg" id="fPrio">' + [[1, "low"], [2, "medium"], [3, "high"]].map(function (p) { return '<button type="button" class="' + ((d.prio || 2) === p[0] ? "on" : "") + '" data-action="prio" data-p="' + p[0] + '">' + T(p[1]) + "</button>"; }).join("") + "</div>" +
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
      '<label class="f">' + T("type") + '</label><div class="seg" id="eType">' + [["study", "study_block"], ["busy", "busy"], ["personal", "personal"]].map(function (x) {
        return '<button type="button" class="' + (d.type === x[0] ? "on" : "") + '" data-action="prio" data-p="' + x[0] + '">' + T(x[1]) + "</button>";
      }).join("") + "</div>" +
      '<div class="g3c"><div><label class="f">' + T("date") + '</label><input id="eDate" type="date" value="' + d.date + '"></div><div><label class="f">' + T("start_t") + '</label><input id="eStart" type="time" value="' + d.start + '"></div><div><label class="f">' + T("end_t") + '</label><input id="eEnd" type="time" value="' + d.end + '"></div></div>' +
      '<label class="f">' + T("color") + "</label>" + swatches("eColor", d.color) +
      '<label class="f">' + T("notes") + '</label><textarea id="eNotes" rows="2">' + esc(d.notes || "") + "</textarea>" + foot("del-event", ev && ev.id, "", "save-event"));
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
  function musicUI() {
    var b = $("#tbMusic"); if (b) { b.classList.toggle("on", Lofi.playing); b.innerHTML = Lofi.playing ? '<span class="eq on"><i></i><i></i><i></i><i></i></span>' : icon("music"); }
    var p = $("#btnLofi"); if (p) { p.className = "btn " + (Lofi.playing ? "" : "primary"); p.innerHTML = Lofi.playing ? icon("pause") + T("lofi_pause") : icon("play") + T("lofi_play"); }
    var r = $("#btnRain"); if (r) r.classList.toggle("on", Lofi.rain);
    var e = $("#eq"); if (e) e.classList.toggle("on", Lofi.playing);
  }
  function toggleRadio() {
    var box = $("#radio"), fr = $("#radioFrame");
    if (box.classList.contains("hidden")) {
      if (Lofi.playing) { Lofi.stop(); musicUI(); }
      fr.innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/jfKfPfyJRdk?autoplay=1&playsinline=1" title="Lofi Girl" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>';
      box.classList.remove("hidden");
    } else { fr.innerHTML = ""; box.classList.add("hidden"); }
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
  var NAV = { inicio: "nav_home", foco: "nav_focus", tareas: "nav_tasks", calendario: "nav_cal", habitos: "nav_habits", ajustes: "nav_settings" };
  function initial() { var n = userName() || (Sync.session ? Sync.session.user.email : ""); return n ? n.trim().charAt(0).toUpperCase() : "?"; }
  function chrome() {
    $$("[data-route]").forEach(function (a) { var r = a.getAttribute("data-route"), lb = $(".lb", a); if (lb) lb.textContent = T(NAV[r]); a.setAttribute("aria-label", T(NAV[r])); });
    $("#navTools").textContent = T("tools"); $("#navClock").textContent = T("tile_clock");
    $("#tbClockBtn").innerHTML = icon("clock"); $("#radioClose").innerHTML = icon("x");
    var ses = Sync.session;
    $("#hAvatar").innerHTML = ses ? esc(initial()) : icon("user");
    $("#userCard").innerHTML = '<span class="avatar">' + (ses ? esc(initial()) : icon("user")) + '</span><span class="u"><b>' + esc(ses ? userName() || ses.user.email.split("@")[0] : T("guest_short")) + "</b><span>" + esc(ses ? ses.user.email : T("sign_in_btn")) + "</span></span>";
    musicUI();
  }
  function render() {
    if (!appOn) return;
    var r = (location.hash || "#inicio").slice(1); if (r === "horario") r = "calendario"; if (!views[r]) r = "inicio";
    var changed = r !== route; route = r;
    var v = $("#view"), y = window.scrollY;
    v.innerHTML = views[r]();
    if (changed) { v.style.animation = "none"; v.offsetHeight; v.style.animation = ""; window.scrollTo(0, 0); calScrolled = false; } else window.scrollTo(0, y);
    $$("[data-route]").forEach(function (a) { a.classList.toggle("active", a.getAttribute("data-route") === r); });
    var n = tasksLate().length + tasksToday().length, nc = $("#navCount"); nc.textContent = n; nc.classList.toggle("hidden", !n);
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

  // ===================== eventos =====================
  function pickSeg(el) { $$("button", el.parentNode).forEach(function (b) { b.classList.toggle("on", b === el); }); }
  document.addEventListener("submit", function (e) { if (e.target.id === "authForm") { e.preventDefault(); doAuth(); } });
  document.addEventListener("click", function (e) {
    unlockAudio();
    var el = e.target.closest("[data-action]"); if (!el) return;
    var a = el.getAttribute("data-action"), id = el.getAttribute("data-id");
    if (a === "aod-exit") { aodExit(); return; }
    if (el.tagName === "SELECT" || (el.tagName === "INPUT" && el.type === "file") || a === "vol") return;
    if (el.tagName === "A" && !el.getAttribute("href")) e.preventDefault();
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
        var np = $("#npw").value; if (np.length < 6) { toast(T("t_cred")); return; }
        Sync.setPassword(np).then(function () { closeModal(); toast(T("pw_changed")); }).catch(function (err) { toast(err.message, 4500); }); break;
      case "logout":
        if (!confirm(T("t_logout"))) return;
        Sync.run().then(function () { Sync.signOut(); Store.clear(); Timer.st = { mode: "focus", running: false, endAt: 0, left: 0, count: 0, taskId: "" }; showAuth("in"); }); break;
      // generales
      case "aod": aodEnter(); break;
      case "fullscreen": toggleFullscreen(); break;
      case "lofi": Lofi.toggle(); musicUI(); break;
      case "rain": Lofi.setRain(!Lofi.rain); musicUI(); break;
      case "radio": toggleRadio(); break;
      case "lang": I18N.set(el.getAttribute("data-l")); if (appOn) { setS({ lang: I18N.lang }); chrome(); render(); } else renderAuth(authMode); break;
      case "theme": LS.setItem("es.theme", el.getAttribute("data-t")); applyTheme(); render(); break;
      case "start": Timer.start(); break;
      case "pause": Timer.pause(); break;
      case "reset": Timer.reset(); break;
      case "skip": Timer.skip(); break;
      case "mode": Timer.setMode(el.getAttribute("data-m")); break;
      case "filter": taskFilter = el.getAttribute("data-f"); render(); break;
      case "new-task": taskForm(null); break;
      case "edit-task": e.stopPropagation(); taskForm(Store.get(id)); break;
      case "toggle-task": var t = Store.get(id), dn = !t.data.done; Store.patch(id, { done: dn, doneAt: dn ? new Date().toISOString() : "" }); if (dn) { celebrate(); chime("break"); } render(); break;
      case "focus-task": Timer.st.taskId = id; Timer.setMode("focus"); location.hash = "#foco"; break;
      case "prio": pickSeg(el); break;
      case "color": el.parentNode.setAttribute("data-color", el.getAttribute("data-c")); pickSeg(el); break;
      case "icon": $("#hIcon").setAttribute("data-icon", el.getAttribute("data-i")); pickSeg(el); break;
      case "close": closeModal(); break;
      case "save-task":
        var ttl = $("#fTitle").value.trim(); if (!ttl) { toast(T("t_need_title")); return; }
        var pb = $("#fPrio .on"), old = id ? Store.get(id) : null;
        Store.put("task", Object.assign({}, old ? old.data : { done: false }, { title: ttl, subject: $("#fSub").value.trim(), due: $("#fDue").value, time: $("#fTime").value, prio: pb ? +pb.getAttribute("data-p") : 2, notes: $("#fNotes").value }), id || null);
        closeModal(); render(); toast(T("t_task_saved")); break;
      case "del-task": if (confirm(T("t_del_task"))) { Store.remove(id); closeModal(); render(); } break;
      case "new-class": classForm(null); break;
      case "edit-class": e.stopPropagation(); classForm(Store.get(id)); break;
      case "save-class":
        var nm = $("#cName").value.trim(); if (!nm) { toast(T("t_need_subject")); return; }
        if (toMin($("#cEnd").value) <= toMin($("#cStart").value)) { toast(T("t_end_after")); return; }
        Store.put("class", { name: nm, day: +$("#cDay").value, start: $("#cStart").value, end: $("#cEnd").value, room: $("#cRoom").value.trim(), teacher: $("#cTeacher").value.trim(), color: $("#cColor").getAttribute("data-color") }, id || null);
        closeModal(); render(); toast(T("t_class_saved")); break;
      case "del-class": if (confirm(T("t_del_class"))) { Store.remove(id); closeModal(); render(); } break;
      case "new-event":
        var k0 = el.getAttribute("data-k");
        eventForm(null, k0 ? { date: k0, start: el.getAttribute("data-s"), end: el.getAttribute("data-e") } : { date: calAnchor > dkey() ? calAnchor : dkey() }); break;
      case "edit-event": e.stopPropagation(); eventForm(Store.get(id)); break;
      case "save-event":
        var et = $("#eTitle").value.trim(); if (!et) { toast(T("t_need_block")); return; }
        if (toMin($("#eEnd").value) <= toMin($("#eStart").value)) { toast(T("t_end_after")); return; }
        var ty = $("#eType .on");
        Store.put("event", { title: et, type: ty ? ty.getAttribute("data-p") : "study", date: $("#eDate").value, start: $("#eStart").value, end: $("#eEnd").value, color: $("#eColor").getAttribute("data-color"), notes: $("#eNotes").value }, id || null);
        closeModal(); render(); toast(T("t_block_saved")); break;
      case "del-event": if (confirm(T("t_del_block"))) { Store.remove(id); closeModal(); render(); } break;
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
      case "del-habit": if (confirm(T("t_del_habit"))) { Store.remove(id); closeModal(); render(); } break;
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
  document.addEventListener("input", function (e) { if (e.target.getAttribute("data-action") === "vol") Lofi.setVolume(+e.target.value); });
  $("#modal").addEventListener("click", function (e) { if (e.target.id === "modal") closeModal(); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { if (aodOn) aodExit(); else closeModal(); }
    if (!appOn || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    if (e.key === " " && route === "foco") { e.preventDefault(); Timer.st.running ? Timer.pause() : Timer.start(); }
    if (e.key === "r" || e.key === "R") aodOn ? aodExit() : aodEnter();
    if (e.key === "m" || e.key === "M") { Lofi.toggle(); musicUI(); }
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
    if (m !== lastMin) { lastMin = m; checkReminders(); refreshBots(); if (aodOn) aodShift(); }
  }, 500);
  setInterval(function () { Sync.run(); }, 60000);
  if ("serviceWorker" in navigator && location.protocol !== "file:") navigator.serviceWorker.register("sw.js").catch(function (e) { console.warn("sw", e); });

  // ===================== arranque =====================
  applyTheme();
  readAuthRedirect().then(function (type) {
    if (Sync.session || LS.getItem("es.guest")) {
      showApp();
      if (type === "recovery") newPasswordForm();
      else if (type === "signup" || type === "magiclink") toast(T("confirmed"), 3500);
    } else showAuth("in");
  });
})();
