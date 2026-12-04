/* Estudio v4 — app de estudio. Sin dependencias; compatible con Safari de iOS 15.
   Textos en i18n.js (inglés por defecto, español, portugués). */
(function () {
  "use strict";

  // ===================== utilidades =====================
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var LS = window.localStorage;
  var CFG = window.ESTUDIO_CONFIG || {};
  var COLORS = ["#f6b4c8", "#b9a8ff", "#86e3c8", "#f5c97a", "#ff9f9f", "#9fd0ff", "#ffcfa8", "#d7c4ff"];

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

  // íconos de línea propios (24x24)
  var ICON = {
    logo: '<path d="M2 20 L9.5 8.5 L12 11 L14.5 7 L22 20 Z" fill="none"/><path d="M12.2 7.6 L14.5 7 L16.6 10.3 L15 9.6 L13.7 10.8 L12.6 9.8 Z" fill="currentColor" stroke="none"/><circle cx="18.5" cy="4.5" r="1.6"/>',
    home: '<path d="M3.5 11 L12 4 L20.5 11"/><path d="M5.5 9.5 V20 H18.5 V9.5"/><path d="M10 20 V14.5 H14 V20"/>',
    focus: '<circle cx="12" cy="13" r="7.5"/><path d="M12 13 V9"/><path d="M12 13 L14.6 14.6"/><path d="M9.5 2.8 H14.5"/><path d="M18.6 6.2 L20 4.8"/>',
    tasks: '<rect x="3.5" y="3.5" width="17" height="17" rx="4.5"/><path d="M8 12.3 L10.8 15 L16.2 9.4"/>',
    calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="3.5"/><path d="M3.5 10 H20.5"/><path d="M8 3 V7"/><path d="M16 3 V7"/><circle cx="8.5" cy="14.5" r=".9" fill="currentColor"/><circle cx="12" cy="14.5" r=".9" fill="currentColor"/><circle cx="15.5" cy="14.5" r=".9" fill="currentColor"/>',
    spark: '<path d="M12 3 C12.8 8 16 11.2 21 12 C16 12.8 12.8 16 12 21 C11.2 16 8 12.8 3 12 C8 11.2 11.2 8 12 3 Z"/>',
    settings: '<path d="M4 7 H14"/><path d="M18 7 H20"/><circle cx="16" cy="7" r="2"/><path d="M4 17 H7"/><path d="M11 17 H20"/><circle cx="9" cy="17" r="2"/><path d="M4 12 H10"/><path d="M14 12 H20"/><circle cx="12" cy="12" r="2"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5 V12 L15 13.8"/>',
    plus: '<path d="M12 5 V19"/><path d="M5 12 H19"/>',
    link: '<path d="M9 6 H6.5 A2.5 2.5 0 0 0 4 8.5 V17.5 A2.5 2.5 0 0 0 6.5 20 H15.5 A2.5 2.5 0 0 0 18 17.5 V15"/><path d="M13 4 H20 V11"/><path d="M20 4 L11 13"/>',
    left: '<path d="M14.5 5 L8 12 L14.5 19"/>', right: '<path d="M9.5 5 L16 12 L9.5 19"/>',
    pin: '<path d="M9 3.5 H15 L14 9 L17.5 12.5 H6.5 L10 9 Z"/><path d="M12 12.5 V20.5"/>',
    flag: '<path d="M5.5 21 V4"/><path d="M5.5 4.5 H17 L14.5 8.5 L17 12.5 H5.5"/>',
    music: '<path d="M9 18 V5.5 L19 3.5 V16"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>',
    globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12 H20.5"/><path d="M12 3.5 C15 6.5 15 17.5 12 20.5 C9 17.5 9 6.5 12 3.5 Z"/>'
  };
  function icon(n, cls) { return '<svg class="icon ' + (cls || "") + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICON[n] + "</svg>"; }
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
    remove: function (id) { var x = this.items[id]; if (!x) return; x.deleted = true; x.updated_at = new Date().toISOString(); this.dirty[id] = 1; this.save(); Sync.soon(); }
  };

  var SETTINGS_ID = "00000000-0000-4000-8000-000000000001";
  var DEFAULTS = { focus: 25, short: 5, long: 15, longEvery: 4, autoBreak: true, remindClass: 10, remindTask: 60, name: "", sound: true, goal: 8,
    scene: "auto", petals: true, aodStyle: "paisaje", quotes: true, dayFrom: 7, dayTo: 23 };
  function S() { var x = Store.get(SETTINGS_ID); return Object.assign({}, DEFAULTS, x ? x.data : {}); }
  function setS(ch) { Store.put("setting", Object.assign(S(), ch), SETTINGS_ID); }

  // ===================== sincronización con Supabase =====================
  var Sync = {
    session: JSON.parse(LS.getItem("es.session") || "null"),
    lastPull: LS.getItem("es.lastPull") || "1970-01-01T00:00:00Z",
    busy: false, timer: null,
    setDot: function (st) { var d = $("#syncDot"); if (d) d.className = "sync-dot " + (st || ""); },
    headers: function (auth) { var h = { apikey: CFG.supabaseKey, "Content-Type": "application/json" }; if (auth && this.session) h.Authorization = "Bearer " + this.session.access_token; return h; },
    auth: function (path, body) {
      return fetch(CFG.supabaseUrl + "/auth/v1/" + path, { method: "POST", headers: this.headers(false), body: JSON.stringify(body) })
        .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.msg || j.error_description || j.message || "Error " + r.status); return j; }); });
    },
    keep: function (j) {
      this.session = { access_token: j.access_token, refresh_token: j.refresh_token, expires_at: Date.now() + (j.expires_in || 3600) * 1000, user: { id: j.user.id, email: j.user.email } };
      LS.setItem("es.session", JSON.stringify(this.session));
    },
    signUp: function (email, pw) { var self = this; return this.auth("signup", { email: email, password: pw }).then(function (j) { if (j.access_token) { self.keep(j); return "in"; } return "confirm"; }); },
    signIn: function (email, pw) { var self = this; return this.auth("token?grant_type=password", { email: email, password: pw }).then(function (j) { self.keep(j); self.lastPull = "1970-01-01T00:00:00Z"; return self.run(); }); },
    signOut: function () { this.session = null; LS.removeItem("es.session"); this.setDot(""); },
    refresh: function () {
      var self = this;
      if (!this.session) return Promise.reject(new Error("no session"));
      if (this.session.expires_at - Date.now() > 60000) return Promise.resolve();
      return this.auth("token?grant_type=refresh_token", { refresh_token: this.session.refresh_token }).then(function (j) { self.keep(j); })
        .catch(function (e) { if (/invalid|not found|revoked/i.test(e.message)) self.signOut(); throw e; });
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
        if (changed) { syncLang(); render(); }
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
      '<defs><linearGradient id="bg1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffd0dd"/><stop offset=".55" stop-color="#f6a8c0"/><stop offset="1" stop-color="#a99bff"/></linearGradient></defs>' +
      '<ellipse cx="60" cy="112" rx="28" ry="4" fill="#000" opacity=".35"/><g class="body">' +
      '<line x1="60" y1="22" x2="60" y2="11" stroke="#8c7bff" stroke-width="3" stroke-linecap="round"/>' +
      '<g class="antenna-tip" transform="translate(60 8)">' + [0, 72, 144, 216, 288].map(function (a) { return '<ellipse cx="0" cy="-4.2" rx="3.2" ry="4.4" fill="#ffd9e4" transform="rotate(' + a + ')"/>'; }).join("") + '<circle r="2" fill="#e0607e"/></g>' +
      '<rect x="16" y="22" width="88" height="72" rx="26" fill="url(#bg1)"/><rect x="26" y="33" width="68" height="48" rx="16" fill="#120f24"/>' +
      '<g class="eyes-normal"><rect class="eye" x="40" y="47" width="10" height="14" rx="5" fill="#ffe6ee"/><rect class="eye" x="70" y="47" width="10" height="14" rx="5" fill="#ffe6ee"/></g>' +
      '<g class="eyes-happy" fill="none" stroke="#86e3c8" stroke-width="4" stroke-linecap="round"><path d="M39 57 l6 -7 l6 7"/><path d="M69 57 l6 -7 l6 7"/></g>' +
      '<g class="eyes-focus" stroke="#ffe6ee" stroke-width="4" stroke-linecap="round"><line x1="38" y1="54" x2="52" y2="52"/><line x1="68" y1="52" x2="82" y2="54"/></g>' +
      '<g class="eyes-sleep" fill="none" stroke="#8a96ab" stroke-width="3.5" stroke-linecap="round"><path d="M39 52 q6 6 12 0"/><path d="M69 52 q6 6 12 0"/></g>' +
      '<path class="mouth-normal" d="M52 68 q8 5 16 0" fill="none" stroke="#f6a8c0" stroke-width="3" stroke-linecap="round"/><path class="mouth-happy" d="M50 66 q10 10 20 0 z" fill="#f6a8c0"/>' +
      '<g class="headset"><path d="M14 58 q0 -46 46 -46 q46 0 46 46" fill="none" stroke="#e8edf6" stroke-width="4"/><rect x="8" y="50" width="12" height="22" rx="5" fill="#e8edf6"/><rect x="100" y="50" width="12" height="22" rx="5" fill="#e8edf6"/></g>' +
      '<rect x="8" y="52" width="8" height="16" rx="4" fill="#6f5fe0"/><rect x="104" y="52" width="8" height="16" rx="4" fill="#6f5fe0"/></g>' +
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
  function botLine() {
    var h = new Date().getHours(), name = S().name ? ", " + S().name : "";
    var late = tasksLate().length, today = tasksToday().length, nx = nextItem();
    if (Timer.st.running && Timer.st.mode === "focus") return T("bit_focus");
    if (h >= 23 || h < 6) return T("bit_late_night", { name: esc(name) });
    if (late) return T("bit_overdue", { name: esc(name), n: late });
    if (nx && !nx.now && nx.inMin <= 60) return T("bit_class_soon", { c: "<b>" + esc(nx.title) + "</b>", n: nx.inMin });
    if (today) return T("bit_due_today", { n: today });
    var p = pomosToday();
    if (p >= S().goal) return T("bit_goal", { n: p });
    return T(h < 12 ? "bit_gm" : h < 19 ? "bit_ga" : "bit_ge") + esc(name) + "! " + (p ? T("bit_count", { n: p }) : T("bit_go"));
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
  function classes() { return Store.list("class").sort(function (a, b) { return a.data.day - b.data.day || toMin(a.data.start) - toMin(b.data.start); }); }
  function events() { return Store.list("event"); }
  // bloques ocupados de un día (clases semanales + bloques fijados)
  function dayBlocks(k) {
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
    return "https://calendar.google.com/calendar/render?action=TEMPLATE&text=" + encodeURIComponent("📚 " + t.data.title) +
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
        "SUMMARY:" + clean("📚 " + t.data.title), "BEGIN:VALARM", "TRIGGER:-PT" + S().remindTask + "M", "ACTION:DISPLAY", "DESCRIPTION:Due", "END:VALARM", "END:VEVENT");
    });
    L.push("END:VCALENDAR");
    download("estudio.ics", L.filter(Boolean).join("\r\n"), "text/calendar");
  }
  function download(name, text, type) {
    var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: type })); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  // ===================== vistas =====================
  var route = "inicio", taskFilter = "semanas";
  var calView = LS.getItem("es.calView") || (window.innerWidth < 700 ? "3" : "7"), calAnchor = dkey(), calScrolled = false;
  var views = {};
  function title(path, txt, extra) { return '<div class="row page-head"><h1><span class="path">~/estudio/' + path + "</span>" + txt + "</h1><span class=\"spacer\"></span>" + (extra || "") + "</div>"; }

  views.inicio = function () {
    var now = new Date(), nx = nextItem(), open = tasksOpen().slice(0, 5), p = pomosToday(), s = S();
    var hb = habits(), hdone = hb.filter(function (h) { return (h.data.log || {})[dkey()]; }).length;
    var free = freeSlots(dkey()).reduce(function (a, x) { return a + x[1] - x[0]; }, 0);
    var nextTxt = nx ? (nx.now ? T("now_label") + ': <b>' + esc(nx.title) + "</b> " + T("until") + " " + nx.end
      : T("next_class") + ': <b>' + esc(nx.title) + "</b> · " + (nx.inMin < 1440 ? T("in_time", { t: dur(nx.inMin) }) : cap(dayName(parseDay(nx.day))) + " " + nx.start)) : T("no_classes");
    return '<div class="grid g3">' +
      '<div class="card hero-clock"><div class="kicker">' + T("today") + " · " + T("phase_" + Scene.phaseFor(now.getHours())) + '</div><div class="big-time" id="homeTime">' + hm(now) + '</div><div class="big-date">' + esc(longDate(now)) + "</div>" +
      (s.quotes ? '<div class="hero-quote">“' + esc(quote()) + '”</div>' : "") +
      '<div class="hero-next">' + nextTxt + ' · <a href="#calendario">' + T("free_today") + " " + dur(free) + "</a></div></div>" +
      '<div class="card glow"><div class="hero"><div class="bot-wrap">' + botSVG(currentBotState()) + '</div><div class="bubble"><div class="prompt"><b>bit</b>@estudio:~$</div>' + botLine() + '<span class="caret"></span></div></div></div>' +
      '<div class="card"><h2>' + T("today").toLowerCase() + '</h2><div class="stats-row">' +
      '<div class="stat"><b>' + p + "<small class='muted'>/" + s.goal + "</small></b><span>" + T("pomodoros") + "</span></div>" +
      '<div class="stat"><b>' + minutesOn(dkey()) + "</b><span>" + T("min_focus") + "</span></div>" +
      '<div class="stat"><b>' + studyStreak() + "🔥</b><span>" + T("streak") + "</span></div></div>" +
      '<div class="small muted" style="margin-top:10px">' + T("habits_n", { a: hdone, b: hb.length }) + "</div></div></div>" +
      '<div class="tiles" style="margin:16px 0">' +
      '<a class="card tile" href="#foco"><span class="ti">' + icon("focus") + '</span><div><div class="tt">' + T("tile_pomo") + '</div><div class="small muted">' + (Timer.st.running ? T("tile_pomo_run", { t: mmss(Timer.remaining()) }) : T("tile_pomo_start")) + "</div></div></a>" +
      '<a class="card tile" data-action="aod"><span class="ti">' + icon("clock") + '</span><div><div class="tt">' + T("tile_clock") + '</div><div class="small muted">' + T("tile_clock_sub") + "</div></div></a>" +
      '<a class="card tile" data-action="new-task"><span class="ti">' + icon("plus") + '</span><div><div class="tt">' + T("tile_task") + '</div><div class="small muted">' + T("tile_task_sub") + "</div></div></a>" +
      '<a class="card tile" href="#calendario"><span class="ti">' + icon("calendar") + '</span><div><div class="tt">' + T("calendar") + '</div><div class="small muted">' + T("free_today") + " " + dur(free) + "</div></div></a></div>" +
      '<div class="card"><div class="row"><h2 style="margin:0">' + T("upcoming") + '</h2><span class="spacer"></span><a class="btn ghost small" href="#tareas">' + T("see_all") + '</a></div><div class="list" style="margin-top:10px">' +
      (open.length ? open.map(taskRow).join("") : '<div class="empty">' + T("nothing_pending") + "</div>") + "</div></div>" + gitLog();
  };
  function gitLog() {
    var k = dkey(), ev = [];
    sessions().forEach(function (x) { if (x.data.day === k && x.data.mode === "focus") ev.push({ at: x.data.at, id: x.id, msg: "focus(" + (x.data.subject || "general").toLowerCase() + "): pomodoro " + x.data.minutes + " min" }); });
    tasks().forEach(function (t) { if (t.data.done && (t.data.doneAt || "").slice(0, 10) === k) ev.push({ at: t.data.doneAt, id: t.id, msg: "feat(tasks): " + t.data.title }); });
    habits().forEach(function (h) { if ((h.data.log || {})[k]) ev.push({ at: h.updated_at, id: h.id, msg: "chore(habit): " + h.data.name }); });
    ev.sort(function (a, b) { return (b.at || "").localeCompare(a.at || ""); });
    return '<div class="card" style="margin-top:16px"><h2>git log --today</h2><div class="log">' + (ev.length ? ev.slice(0, 8).map(function (e) {
      var d = new Date(e.at); return '<div><span class="h">' + e.id.slice(0, 7) + '</span> <span class="m">' + (isNaN(d) ? "" : hm(d)) + '</span> <span class="a">' + esc(e.msg) + "</span></div>";
    }).join("") : '<div class="m">' + T("git_empty") + "</div>") + "</div></div>";
  }

  function subjColor(s) {
    if (!s) return "transparent";
    var c = classes().filter(function (x) { return x.data.name === s; })[0]; if (c) return c.data.color;
    var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return COLORS[h % COLORS.length];
  }
  function taskRow(t) {
    var d = t.data, cls = d.done ? "done" : "", due = taskDueMs(t);
    if (!d.done && due < Date.now()) cls += " late"; else if (!d.done && d.due === dkey()) cls += " today";
    var when = d.due ? relDay(d.due) + (d.time ? " " + d.time : "") : T("no_date");
    return '<div class="item ' + cls + '" style="border-left-color:' + (/late|today/.test(cls) ? "" : subjColor(d.subject)) + '">' +
      '<button class="check ' + (d.done ? "on" : "") + '" data-action="toggle-task" data-id="' + t.id + '" aria-label="✓">✓</button>' +
      '<div class="grow" data-action="edit-task" data-id="' + t.id + '"><div class="t">' + esc(d.title) + "</div>" +
      '<div class="s"><span class="prio-' + (d.prio || 1) + '">' + "●".repeat(d.prio || 1) + "</span> " + esc(when) +
      (d.subject ? ' · <span style="color:' + subjColor(d.subject) + '">' + esc(d.subject) + "</span>" : "") + (d.points ? " · " + d.points + " " + T("pts") : "") + "</div></div>" +
      (d.url ? '<a class="btn ghost small" href="' + esc(d.url) + '" target="_blank" rel="noopener" title="' + T("open_canvas") + '">' + icon("link") + "</a>" : "") +
      (d.done ? "" : '<button class="btn ghost small" data-action="focus-task" data-id="' + t.id + '" title="' + T("pomo_with") + '">' + icon("focus") + "</button>") + "</div>";
  }
  function weekStart(k) { var d = parseDay(k); return addDays(d, -((d.getDay() + 6) % 7)); }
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
        ttl = (diff === 0 ? T("this_week") : diff === 1 ? T("next_week") : diff < 0 ? T("overdue") : T("in_weeks", { n: diff })) + ' <span class="wk-range">' + rangeLabel(a, addDays(a, 6)) + "</span>";
      }
      var byDay = {}, days = [], subj = {};
      items.forEach(function (t) { var dk = t.data.due || ""; if (!byDay[dk]) { byDay[dk] = []; days.push(dk); } byDay[dk].push(t); if (t.data.subject) subj[t.data.subject] = (subj[t.data.subject] || 0) + 1; });
      days.sort();
      return '<section class="week-group"><div class="wk-head"><h3>' + ttl + '</h3><span class="wk-meta">' + T("n_tasks", { n: items.length }) + (pts ? " · " + pts + " " + T("pts") : "") + "</span></div>" +
        '<div class="row wrap" style="margin:0 0 10px">' + Object.keys(subj).map(function (s) { return '<span class="chip" style="color:' + subjColor(s) + '">● ' + esc(s) + " " + subj[s] + "</span>"; }).join("") + "</div>" +
        days.map(function (dk) {
          return '<div class="day-label">' + (dk ? esc(relDay(dk)) + " · " + fmt(parseDay(dk), { weekday: "long", day: "numeric" }) : "") + '</div><div class="list">' +
            byDay[dk].sort(function (x, y) { return (x.data.subject || "").localeCompare(y.data.subject || "") || (y.data.prio || 1) - (x.data.prio || 1); }).map(taskRow).join("") + "</div>";
        }).join("") + "</section>";
    }).join("");
  }

  views.foco = function () {
    var st = Timer.st, total = Timer.dur(st.mode), left = Timer.remaining(), frac = Math.max(0, Math.min(1, left / total));
    var C = 2 * Math.PI * 140, s = S(), t = st.taskId ? Store.get(st.taskId) : null;
    var dots = ""; for (var i = 0; i < s.longEvery; i++) dots += "<i class='" + (i < (st.count % s.longEvery) ? "on" : "") + "'></i>";
    var label = st.mode === "focus" ? T("focus") : st.mode === "short" ? T("short_break") : T("long_break");
    var opts = tasksOpen().map(function (x) { return '<option value="' + x.id + '"' + (x.id === st.taskId ? " selected" : "") + ">" + esc(x.data.title) + (x.data.subject ? " · " + esc(x.data.subject) : "") + "</option>"; }).join("");
    return '<div class="pomo">' +
      '<div class="seg" style="width:100%;max-width:440px">' + ["focus", "short", "long"].map(function (m) {
        return '<button class="' + (st.mode === m ? "on" : "") + '" data-action="mode" data-m="' + m + '">' + T(m === "focus" ? "m_focus" : m === "short" ? "m_short" : "m_long", { n: m === "focus" ? s.focus : m === "short" ? s.short : s.long }) + "</button>";
      }).join("") + "</div>" +
      '<div class="ring ' + (st.mode !== "focus" ? "brk" : "") + '"><svg viewBox="0 0 300 300"><defs>' +
      '<linearGradient id="g1"><stop offset="0" stop-color="#ffd0dd"/><stop offset=".5" stop-color="#f6a8c0"/><stop offset="1" stop-color="#b9a8ff"/></linearGradient>' +
      '<linearGradient id="g2"><stop offset="0" stop-color="#86e3c8"/><stop offset="1" stop-color="#9fd0ff"/></linearGradient></defs>' +
      '<circle class="track" cx="150" cy="150" r="140" fill="none" stroke-width="10"/>' +
      '<circle class="prog" id="ringProg" cx="150" cy="150" r="140" fill="none" stroke-width="10" stroke-dasharray="' + C + '" stroke-dashoffset="' + (C * (1 - frac)) + '"/></svg>' +
      '<div class="ring-center"><div style="width:58px;margin-bottom:2px">' + botSVG(currentBotState()) + '</div><div class="ring-time" id="ringTime">' + mmss(left) + '</div><div class="ring-label">' + label + '</div><div class="dots">' + dots + "</div></div></div>" +
      '<div class="ctrls">' + (st.running ? '<button class="btn violet" data-action="pause">❚❚ ' + T("pause") + "</button>" : '<button class="btn primary" data-action="start">▶ ' + (left < total ? T("resume") : T("start")) + "</button>") +
      '<button class="btn ghost" data-action="reset">↺</button><button class="btn ghost" data-action="skip">⏭</button></div>' +
      '<div class="card" style="width:100%;max-width:440px"><label class="f" style="margin-top:0">' + T("working_on") + '</label><select data-action="pick-task"><option value="">' + T("no_task") + "</option>" + opts + "</select>" +
      '<div class="row" style="margin-top:12px"><span class="small muted">' + T("today_stats", { p: pomosToday(), m: minutesOn(dkey()) }) + '</span><span class="spacer"></span><button class="btn ghost small" data-action="aod">◐ ' + T("clock_screen") + "</button></div></div>" +
      '<div class="card music" style="width:100%;max-width:440px"><div class="row"><h2 style="margin:0">lofi.play()</h2><span class="spacer"></span><span class="eq' + (Lofi.playing ? " on" : "") + '" id="eq"><i></i><i></i><i></i><i></i></span></div>' +
      '<div class="row wrap" style="margin-top:12px"><button id="btnLofi" class="btn ' + (Lofi.playing ? "violet" : "primary") + '" data-action="lofi">' + (Lofi.playing ? "❚❚ " + T("lofi_pause") : "▶ " + T("lofi_play")) + "</button>" +
      '<button id="btnRain" class="btn ghost' + (Lofi.rain ? " on" : "") + '" data-action="rain">🌧 ' + T("rain") + '</button><button class="btn ghost" data-action="radio">📻 ' + T("radio") + "</button></div>" +
      '<div class="row" style="margin-top:12px"><span class="small muted">' + T("vol") + '</span><input type="range" min="0" max="1" step="0.05" value="' + Lofi.volume + '" data-action="vol" style="flex:1"></div>' +
      '<p class="small muted" style="margin:8px 0 0">' + T("lofi_note") + "</p></div></div>";
  };

  views.tareas = function () {
    var k = dkey(), body, open = tasksOpen();
    if (taskFilter === "semanas") body = open.length ? weekGroups(open) : '<div class="empty">' + T("nothing_pending") + "</div>";
    else if (taskFilter === "hoy") { var l = open.filter(function (t) { return t.data.due && t.data.due <= k; }); body = l.length ? '<div class="list">' + l.map(taskRow).join("") + "</div>" : '<div class="empty">' + T("nothing_today") + "</div>"; }
    else if (taskFilter === "materias") {
      var by = {}; open.forEach(function (t) { var s = t.data.subject || T("no_subject"); (by[s] = by[s] || []).push(t); });
      body = Object.keys(by).sort().map(function (s) {
        var pts = by[s].reduce(function (a, t) { return a + (t.data.points || 0); }, 0);
        return '<section class="week-group"><div class="wk-head"><h3 style="color:' + subjColor(s) + '">' + esc(s) + '</h3><span class="wk-meta">' + T("n_pending", { n: by[s].length }) + (pts ? " · " + pts + " " + T("pts") : "") + '</span></div><div class="list">' + by[s].map(taskRow).join("") + "</div></section>";
      }).join("") || '<div class="empty">' + T("nothing_pending") + "</div>";
    } else {
      var h = tasks().filter(function (t) { return t.data.done; }).sort(function (a, b) { return (b.data.doneAt || "").localeCompare(a.data.doneAt || ""); }).slice(0, 60);
      body = h.length ? '<div class="list">' + h.map(taskRow).join("") + "</div>" : '<div class="empty">' + T("no_done") + "</div>";
    }
    return title("tasks", T("tasks"), '<span class="chip ' + (tasksLate().length ? "on" : "") + '">' + T("overdue_n", { n: tasksLate().length }) + "</span>") +
      '<div class="seg" style="margin-bottom:18px">' + [["semanas", "by_week"], ["hoy", "today"], ["materias", "by_subject"], ["hechas", "done_f"]].map(function (f) {
        return '<button class="' + (taskFilter === f[0] ? "on" : "") + '" data-action="filter" data-f="' + f[0] + '">' + T(f[1]) + "</button>";
      }).join("") + "</div>" + body + '<button class="fab" data-action="new-task" aria-label="+">' + icon("plus") + "</button>";
  };

  // ---------- calendario (estilo agenda por horas) ----------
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
      // franjas libres (fondo)
      freeSlots(k).forEach(function (f) { var a = Math.max(f[0], H0 * 60), b = Math.min(f[1], H1 * 60); if (b > a) html += '<div class="cal-free" style="top:' + ((a - H0 * 60) / 60 * HOUR) + "px;height:" + ((b - a) / 60 * HOUR) + 'px"></div>'; });
      blocks.forEach(function (b) {
        var a = Math.max(b.s, H0 * 60), e = Math.min(b.e, H1 * 60); if (e <= a) return;
        var w = 100 / b.lanes, top = (a - H0 * 60) / 60 * HOUR, hgt = Math.max(20, (e - a) / 60 * HOUR - 2);
        html += '<div class="cal-ev ' + b.kind + (b.type ? " t-" + b.type : "") + '" data-action="' + (b.kind === "class" ? "edit-class" : "edit-event") + '" data-id="' + b.id + '" style="top:' + top + "px;height:" + hgt + "px;left:calc(" + (b.lane * w) + "% + 2px);width:calc(" + w + "% - 4px);--c:" + b.color + '">' +
          '<b>' + (b.kind === "event" ? icon("pin", "mini") : "") + esc(b.title) + "</b><span>" + fromMin(b.s) + "–" + fromMin(b.e) + (b.sub ? " · " + esc(b.sub) : "") + "</span></div>";
      });
      sessions().forEach(function (x) { // pomodoros hechos: barra fina a la izquierda
        if (x.data.day !== k || x.data.mode !== "focus") return; var end = new Date(x.data.at), e = end.getHours() * 60 + end.getMinutes(), a = e - x.data.minutes;
        if (e > H0 * 60 && a < H1 * 60) html += '<div class="cal-focus" title="' + T("focus_done") + '" style="top:' + ((Math.max(a, H0 * 60) - H0 * 60) / 60 * HOUR) + "px;height:" + ((Math.min(e, H1 * 60) - Math.max(a, H0 * 60)) / 60 * HOUR) + 'px"></div>';
      });
      var dueAt = {}, dueOrder = []; // entregas agrupadas por hora
      tasksOpen().forEach(function (t) { if (t.data.due !== k) return; var tm = t.data.time || "23:59"; if (!dueAt[tm]) { dueAt[tm] = []; dueOrder.push(tm); } dueAt[tm].push(t); });
      dueOrder.sort().forEach(function (tm, gi) {
        var list = dueAt[tm], t = list[0], m = toMin(tm); if (m < H0 * 60 || m > H1 * 60) m = Math.min(Math.max(m, H0 * 60), H1 * 60 - 20);
        var top = (m - H0 * 60) / 60 * HOUR - 11;
        html += list.length === 1
          ? '<div class="cal-due" data-action="edit-task" data-id="' + t.id + '" style="top:' + top + 'px;--c:' + subjColor(t.data.subject) + '">' + icon("flag", "mini") + esc(t.data.title) + "</div>"
          : '<a class="cal-due many" href="#tareas" title="' + esc(list.map(function (x) { return x.data.title; }).join("\n")) + '" style="top:' + top + 'px;--c:#ff9f9f">' + icon("flag", "mini") + T("n_due", { n: list.length }) + " · " + tm + "</a>";
      });
      if (k === today && nowMin >= H0 * 60 && nowMin <= H1 * 60) html += '<div class="cal-now" id="calNow" style="top:' + ((nowMin - H0 * 60) / 60 * HOUR) + 'px"></div>';
      return '<div class="cal-col' + (k === today ? " today" : "") + '" data-action="cal-slot" data-k="' + k + '" style="height:' + ((H1 - H0) * HOUR) + 'px">' + html + "</div>";
    }).join("");
    var free = days.map(function (d) {
      var k = dkey(d), fs = freeSlots(k); if (!fs.length) return "";
      return '<div class="free-day"><span class="day-label" style="margin:0">' + esc(relDay(k)) + "</span>" + fs.map(function (f) {
        return '<button class="chip free" data-action="new-event" data-k="' + k + '" data-s="' + fromMin(f[0]) + '" data-e="' + fromMin(Math.min(f[0] + 60, f[1])) + '">' + fromMin(f[0]) + "–" + fromMin(f[1]) + " · " + dur(f[1] - f[0]) + "</button>";
      }).join("") + "</div>";
    }).join("");
    var freeToday = freeSlots(today).reduce(function (a, x) { return a + x[1] - x[0]; }, 0);
    return title("calendar", T("calendar"), '<span class="chip on-ok">' + T("free_today") + " · " + dur(freeToday) + "</span>") +
      '<div class="cal-bar"><div class="row"><button class="btn ghost small" data-action="cal-prev" aria-label="‹">' + icon("left") + '</button><button class="btn ghost small" data-action="cal-today">' + T("today") + '</button><button class="btn ghost small" data-action="cal-next" aria-label="›">' + icon("right") + "</button>" +
      '<span class="cal-range">' + rangeLabel(days[0], days[days.length - 1]) + "</span></div>" +
      '<div class="row"><div class="seg">' + [["1", "day"], ["3", "three_days"], ["7", "week"]].map(function (v) { return '<button class="' + (calView === v[0] ? "on" : "") + '" data-action="cal-view" data-v="' + v[0] + '">' + T(v[1]) + "</button>"; }).join("") + "</div>" +
      '<button class="btn primary small" data-action="new-event">' + icon("pin", "mini") + " " + T("new_block") + '</button><button class="btn ghost small" data-action="new-class">+ ' + T("new_class") + '</button><button class="btn ghost small" data-action="ics">⇩ ' + T("export_cal") + "</button></div></div>" +
      '<div class="cal card" style="--n:' + days.length + '"><div class="cal-head"><div class="cal-gut"></div>' + head + '</div><div class="cal-scroll" id="calScroll"><div class="cal-body"><div class="cal-gut">' + hours + "</div>" + cols + "</div></div></div>" +
      '<p class="small muted" style="margin:8px 4px 16px">' + T("cal_hint") + "</p>" +
      '<div class="card"><h2>' + T("free_slots").toLowerCase() + "</h2>" + (free || '<div class="empty">' + T("no_free") + "</div>") + "</div>";
  };

  views.habitos = function () {
    var hb = habits(), days = []; for (var i = 6; i >= 0; i--) days.push(addDays(new Date(), -i));
    var maxP = 1, week = days.map(function (d) { var k = dkey(d), p = pomosOn(k); if (p > maxP) maxP = p; return { d: d, p: p, m: minutesOn(k) }; });
    var totalM = week.reduce(function (a, x) { return a + x.m; }, 0), done7 = tasks().filter(function (t) { return t.data.done && t.data.doneAt && t.data.doneAt.slice(0, 10) >= dkey(days[0]); }).length;
    var bySub = {}; sessions().forEach(function (s) { if (s.data.day >= dkey(days[0]) && s.data.mode === "focus") { var k = s.data.subject || T("no_subject"); bySub[k] = (bySub[k] || 0) + s.data.minutes; } });
    return title("habits", T("habits"), '<button class="btn ghost small" data-action="new-habit">+ ' + T("new_habit") + "</button>") +
      '<div class="card" style="margin-bottom:14px"><div class="list">' + (hb.length ? hb.map(function (h) {
        var log = h.data.log || {};
        return '<div class="item habit"><div class="grow" data-action="edit-habit" data-id="' + h.id + '"><div class="t">' + esc(h.data.icon || "★") + " " + esc(h.data.name) + '</div><div class="s">' + T("habit_streak", { n: streak(h) }) + '</div></div><div class="habit-days">' +
          days.map(function (d) { var k = dkey(d); return '<button class="' + (log[k] ? "on" : "") + '" data-action="habit-day" data-id="' + h.id + '" data-k="' + k + '">' + dayName(d, "narrow") + "</button>"; }).join("") + "</div></div>";
      }).join("") : '<div class="empty">' + T("habits_empty") + "</div>") + "</div></div>" +
      '<div class="grid g2"><div class="card"><h2>' + T("pomos_week") + '</h2><div class="bars">' + week.map(function (x) {
        return '<div class="b"><em>' + (x.p || "") + '</em><i style="height:' + Math.round(x.p / maxP * 100) + '%"></i><span>' + dayName(x.d, "short") + "</span></div>";
      }).join("") + '</div></div><div class="card"><h2>' + T("summary") + '</h2><div class="stats-row" style="margin-bottom:12px">' +
      '<div class="stat"><b>' + Math.floor(totalM / 60) + "h " + (totalM % 60) + "</b><span>" + T("of_focus") + '</span></div><div class="stat"><b>' + done7 + "</b><span>" + T("tasks_done") + '</span></div><div class="stat"><b>' + studyStreak() + "🔥</b><span>" + T("streak") + "</span></div></div>" +
      '<div class="list">' + Object.keys(bySub).sort(function (a, b) { return bySub[b] - bySub[a]; }).map(function (k) {
        return '<div class="row small"><span style="flex:1">' + esc(k) + '</span><span class="muted">' + bySub[k] + " min</span></div>";
      }).join("") + "</div></div></div>";
  };

  views.ajustes = function () {
    var s = S(), ses = Sync.session;
    function opt(v, cur, txt) { return '<option value="' + v + '"' + (String(cur) === String(v) ? " selected" : "") + ">" + txt + "</option>"; }
    var hoursOpt = function (cur) { var o = ""; for (var h = 0; h <= 24; h++) o += opt(h, cur, pad(h) + ":00"); return o; };
    return title("settings", T("settings")) +
      '<div class="card" style="margin-bottom:14px"><h2>' + T("language").toLowerCase() + '</h2><div class="seg">' + I18N.langs.map(function (l) {
        return '<button class="' + (I18N.lang === l[0] ? "on" : "") + '" data-action="lang" data-l="' + l[0] + '">' + l[1] + "</button>";
      }).join("") + "</div></div>" +
      '<div class="card" style="margin-bottom:14px"><h2>' + T("account") + "</h2>" +
      (ses ? '<div class="row"><div style="flex:1"><div>' + esc(ses.user.email) + '</div><div class="small muted">' + T("synced_note") + '</div></div><button class="btn ghost small" data-action="sync-now">↻</button><button class="btn ghost small danger" data-action="logout">' + T("logout") + "</button></div>"
        : '<p class="small muted" style="margin-top:0">' + T("login_note") + "</p>" +
        '<label class="f">' + T("email") + '</label><input id="authEmail" type="email" autocomplete="email" inputmode="email">' +
        '<label class="f">' + T("password") + '</label><input id="authPw" type="password" autocomplete="current-password">' +
        '<div class="row" style="margin-top:12px"><button class="btn primary" style="flex:1" data-action="login">' + T("login") + '</button><button class="btn ghost" style="flex:1" data-action="signup">' + T("signup") + "</button></div>") + "</div>" +
      '<div class="card" style="margin-bottom:14px"><h2>' + T("landscape") + '</h2><div class="grid g2"><div><label class="f">' + T("scene") + '</label><select data-set="scene">' +
      ["auto", "amanecer", "dia", "atardecer", "noche"].map(function (v) { return opt(v, s.scene, T("scene_" + v)); }).join("") + "</select></div>" +
      '<div><label class="f">' + T("clock_mode") + '</label><select data-set="aodStyle">' + opt("paisaje", s.aodStyle, T("clock_color")) + opt("negro", s.aodStyle, T("clock_black")) + "</select></div></div>" +
      '<div class="row wrap" style="margin-top:12px;gap:18px"><label class="row small"><input type="checkbox" data-set="petals"' + (s.petals ? " checked" : "") + "> " + T("petals") + "</label>" +
      '<label class="row small"><input type="checkbox" data-set="quotes"' + (s.quotes ? " checked" : "") + "> " + T("quotes_on") + "</label></div>" +
      '<div class="row wrap" style="margin-top:12px"><button class="btn ghost small" data-action="fullscreen">⛶ ' + T("fullscreen") + '</button><span class="small muted">' + T("lock_note") + "</span></div></div>" +
      '<div class="card" style="margin-bottom:14px"><h2>pomodoro</h2><div class="grid g2">' +
      num("focus", T("s_focus"), s.focus) + num("short", T("s_short"), s.short) + num("long", T("s_long"), s.long) + num("longEvery", T("s_every"), s.longEvery) + num("goal", T("s_goal"), s.goal) +
      '<div><label class="f">' + T("s_name") + '</label><input data-set="name" value="' + esc(s.name) + '"></div></div>' +
      '<div class="row wrap" style="margin-top:12px;gap:18px"><label class="row small"><input type="checkbox" data-set="autoBreak"' + (s.autoBreak ? " checked" : "") + "> " + T("s_auto") + "</label>" +
      '<label class="row small"><input type="checkbox" data-set="sound"' + (s.sound ? " checked" : "") + "> " + T("s_sound") + "</label></div></div>" +
      '<div class="card" style="margin-bottom:14px"><h2>' + T("calendar").toLowerCase() + '</h2><div class="grid g2"><div><label class="f">' + T("day_range") + " · " + T("day_from") + '</label><select data-set="dayFrom" data-num="1">' + hoursOpt(s.dayFrom) + "</select></div>" +
      '<div><label class="f">' + T("day_to") + '</label><select data-set="dayTo" data-num="1">' + hoursOpt(s.dayTo) + "</select></div></div></div>" +
      '<div class="card" style="margin-bottom:14px"><h2>' + T("reminders") + '</h2><div class="grid g2">' + num("remindClass", T("s_rc"), s.remindClass) + num("remindTask", T("s_rt"), s.remindTask) + "</div>" +
      '<p class="small muted">' + T("rem_note") + '</p><button class="btn ghost small" data-action="notif">' + T("allow_notif") + "</button></div>" +
      '<div class="card"><h2>' + T("data") + '</h2><div class="row wrap"><button class="btn ghost small" data-action="export">' + T("export") + '</button><label class="btn ghost small">' + T("import") + '<input type="file" accept=".json" data-action="import" class="hidden"></label></div>' +
      '<p class="small muted">Estudio v4</p></div>';
  };
  function num(k, l, v) { return '<div><label class="f">' + l + '</label><input type="number" min="1" max="180" inputmode="numeric" data-set="' + k + '" value="' + v + '"></div>'; }

  // ===================== formularios =====================
  function openModal(html) { $("#modalCard").innerHTML = html; $("#modal").classList.remove("hidden"); var f = $("#modalCard input"); if (f && window.innerWidth > 700) f.focus(); }
  function closeModal() { $("#modal").classList.add("hidden"); $("#modalCard").innerHTML = ""; }
  function footer(delAction, id) {
    return '<div class="row wrap" style="margin-top:18px">' + (id ? '<button class="btn ghost danger" data-action="' + delAction + '" data-id="' + id + '">' + T("delete") + "</button>" : "") +
      '<span class="spacer"></span><button class="btn ghost" data-action="close">' + T("cancel") + "</button>";
  }
  function taskForm(t) {
    var d = t ? t.data : { title: "", subject: "", due: dkey(), time: "", prio: 2, notes: "" };
    var subs = {}; tasks().forEach(function (x) { if (x.data.subject) subs[x.data.subject] = 1; }); classes().forEach(function (c) { subs[c.data.name] = 1; });
    openModal("<h2>" + T(t ? "edit_task" : "new_task") + "</h2>" +
      '<label class="f">' + T("what") + '</label><input id="fTitle" value="' + esc(d.title) + '" placeholder="' + T("what_ph") + '">' +
      '<label class="f">' + T("subject") + '</label><input id="fSub" list="subList" value="' + esc(d.subject) + '"><datalist id="subList">' + Object.keys(subs).map(function (s) { return '<option value="' + esc(s) + '">'; }).join("") + "</datalist>" +
      '<div class="grid g2"><div><label class="f">' + T("due_date") + '</label><input id="fDue" type="date" value="' + esc(d.due || "") + '"></div><div><label class="f">' + T("time") + '</label><input id="fTime" type="time" value="' + esc(d.time || "") + '"></div></div>' +
      '<label class="f">' + T("priority") + '</label><div class="seg" id="fPrio">' + [[1, "low"], [2, "medium"], [3, "high"]].map(function (p) { return '<button type="button" class="' + ((d.prio || 2) === p[0] ? "on" : "") + '" data-action="prio" data-p="' + p[0] + '">' + T(p[1]) + "</button>"; }).join("") + "</div>" +
      '<label class="f">' + T("notes") + '</label><textarea id="fNotes" rows="3">' + esc(d.notes || "") + "</textarea>" +
      footer("del-task", t && t.id) + (t && d.url ? '<a class="btn ghost" target="_blank" rel="noopener" href="' + esc(d.url) + '">Canvas ↗</a>' : "") +
      (t && d.due ? '<a class="btn ghost" target="_blank" rel="noopener" href="' + gcalLink(t) + '">+ Google Calendar</a>' : "") +
      '<button class="btn primary" data-action="save-task" data-id="' + (t ? t.id : "") + '">' + T("save") + "</button></div>");
  }
  function swatches(id, cur) { return '<div class="swatches" id="' + id + '" data-color="' + cur + '">' + COLORS.map(function (col) { return '<button type="button" class="' + (col === cur ? "on" : "") + '" style="background:' + col + '" data-action="color" data-c="' + col + '"></button>'; }).join("") + "</div>"; }
  function classForm(c) {
    var d = c ? c.data : { name: "", day: new Date().getDay() || 1, start: "08:00", end: "10:00", room: "", teacher: "", color: COLORS[classes().length % COLORS.length] };
    var wk = [1, 2, 3, 4, 5, 6, 0].map(function (i) { var x = addDays(new Date(2024, 0, 7), i); return '<option value="' + i + '"' + (d.day === i ? " selected" : "") + ">" + cap(dayName(x)) + "</option>"; }).join("");
    openModal("<h2>" + T(c ? "edit_class" : "new_class_t") + "</h2>" +
      '<label class="f">' + T("subject") + '</label><input id="cName" value="' + esc(d.name) + '" placeholder="' + T("class_ph") + '">' +
      '<label class="f">' + T("weekday") + '</label><select id="cDay">' + wk + "</select>" +
      '<div class="grid g2"><div><label class="f">' + T("start_t") + '</label><input id="cStart" type="time" value="' + d.start + '"></div><div><label class="f">' + T("end_t") + '</label><input id="cEnd" type="time" value="' + d.end + '"></div></div>' +
      '<div class="grid g2"><div><label class="f">' + T("room") + '</label><input id="cRoom" value="' + esc(d.room || "") + '"></div><div><label class="f">' + T("teacher") + '</label><input id="cTeacher" value="' + esc(d.teacher || "") + '"></div></div>' +
      '<label class="f">' + T("color") + "</label>" + swatches("cColor", d.color) +
      footer("del-class", c && c.id) + '<button class="btn primary" data-action="save-class" data-id="' + (c ? c.id : "") + '">' + T("save") + "</button></div>");
  }
  function eventForm(ev, pre) {
    var d = ev ? ev.data : Object.assign({ title: "", type: "study", date: dkey(), start: "14:00", end: "15:00", color: COLORS[1], notes: "" }, pre || {});
    openModal("<h2>" + T(ev ? "edit_block" : "new_block_t") + "</h2>" +
      '<label class="f">' + T("block_title") + '</label><input id="eTitle" value="' + esc(d.title) + '" placeholder="' + T("block_ph") + '">' +
      '<label class="f">' + T("type") + '</label><div class="seg" id="eType">' + [["study", "study_block"], ["busy", "busy"], ["personal", "personal"]].map(function (x) {
        return '<button type="button" class="' + (d.type === x[0] ? "on" : "") + '" data-action="prio" data-p="' + x[0] + '">' + T(x[1]) + "</button>";
      }).join("") + "</div>" +
      '<div class="grid g3c"><div><label class="f">' + T("date") + '</label><input id="eDate" type="date" value="' + d.date + '"></div><div><label class="f">' + T("start_t") + '</label><input id="eStart" type="time" value="' + d.start + '"></div><div><label class="f">' + T("end_t") + '</label><input id="eEnd" type="time" value="' + d.end + '"></div></div>' +
      '<label class="f">' + T("color") + "</label>" + swatches("eColor", d.color) +
      '<label class="f">' + T("notes") + '</label><textarea id="eNotes" rows="2">' + esc(d.notes || "") + "</textarea>" +
      footer("del-event", ev && ev.id) + '<button class="btn primary" data-action="save-event" data-id="' + (ev ? ev.id : "") + '">' + T("save") + "</button></div>");
  }
  function habitForm(h) {
    var d = h ? h.data : { name: "", icon: "📖" };
    openModal("<h2>" + T(h ? "edit_habit" : "new_habit_t") + "</h2>" +
      '<label class="f">' + T("habit") + '</label><input id="hName" value="' + esc(d.name) + '" placeholder="' + T("habit_ph") + '">' +
      '<label class="f">' + T("icon") + '</label><div class="swatches" id="hIcon" data-icon="' + esc(d.icon) + '">' + ["📖", "🧠", "💧", "🏃", "😴", "🧘", "✍️", "💻", "🎸", "🍎"].map(function (i) {
        return '<button type="button" class="emoji' + (i === d.icon ? " on" : "") + '" data-action="icon" data-i="' + i + '">' + i + "</button>";
      }).join("") + "</div>" + footer("del-habit", h && h.id) + '<button class="btn primary" data-action="save-habit" data-id="' + (h ? h.id : "") + '">' + T("save") + "</button></div>");
  }

  // ===================== modo reloj =====================
  var wakeLock = null, aodOn = false, lastQuote = "";
  function aodEnter() {
    aodOn = true; $("#aod").classList.remove("hidden"); $("#aodBot").innerHTML = botSVG(currentBotState());
    if (!$("#aodFuji").innerHTML) $("#aodFuji").innerHTML = Scene.fujiOutline();
    var scenic = S().aodStyle !== "negro";
    $("#aod").classList.toggle("scenic", scenic);
    if (scenic) {
      var pet = ""; for (var i = 0; i < 7; i++) pet += '<i class="petal" style="left:' + (Math.random() * 100).toFixed(0) + '%;width:10px;height:7px;animation-duration:' + (14 + Math.random() * 10).toFixed(1) + "s," + (3 + Math.random() * 3).toFixed(1) + "s;animation-delay:-" + (Math.random() * 20).toFixed(1) + 's,0s"></i>';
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
    $("#aodTimer").textContent = st.running || st.left ? (st.mode === "focus" ? "◷ " + T("aod_focus") + " " : "☕ " + T("aod_break") + " ") + mmss(Timer.remaining()) + (st.running ? "" : " " + T("aod_paused")) : "";
    var nx = nextItem(), t = tasksOpen()[0], parts = [];
    if (nx && nx.inMin < 1440) parts.push(nx.now ? T("now_label") + ": " + nx.title : nx.title + " · " + T("in_time", { t: dur(nx.inMin) }));
    if (t) parts.push(T("aod_due", { t: t.data.title + (t.data.due ? " · " + relDay(t.data.due) : "") }));
    $("#aodNext").textContent = parts.join("   •   ");
    var q = S().quotes ? quote() : "", qe = $("#aodQuote");
    if (q !== lastQuote) { lastQuote = q; qe.classList.remove("show"); setTimeout(function () { qe.textContent = q ? "“" + q + "”" : ""; qe.classList.add("show"); }, 600); }
  }

  // ===================== música =====================
  function musicUI() {
    var b = $("#tbMusic"); if (b) { b.classList.toggle("on", Lofi.playing); b.innerHTML = icon("music") + (Lofi.playing ? "<span>lofi</span>" : ""); }
    var p = $("#btnLofi"); if (p) { p.className = "btn " + (Lofi.playing ? "violet" : "primary"); p.textContent = Lofi.playing ? "❚❚ " + T("lofi_pause") : "▶ " + T("lofi_play"); }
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
  function chrome() {
    $$(".rail a").forEach(function (a) { var r = a.getAttribute("data-route"), lb = $(".lb", a); if (lb) lb.textContent = T(NAV[r]); a.setAttribute("aria-label", T(NAV[r])); });
    var cb = $("#tbClockBtn"); if (cb) cb.innerHTML = icon("clock") + "<span>" + T("clock_btn") + "</span>";
    musicUI();
  }
  function render() {
    var r = (location.hash || "#inicio").slice(1); if (r === "horario") r = "calendario"; if (!views[r]) r = "inicio";
    var changed = r !== route; route = r;
    var v = $("#view"), y = window.scrollY;
    v.innerHTML = views[r]();
    if (changed) { v.style.animation = "none"; v.offsetHeight; v.style.animation = ""; window.scrollTo(0, 0); calScrolled = false; } else window.scrollTo(0, y);
    $$(".rail a").forEach(function (a) { a.classList.toggle("active", a.getAttribute("data-route") === r); });
    if (r === "calendario") {
      var sc = $("#calScroll");
      if (sc) { if (!calScrolled) { var n = new Date(); sc.scrollTop = Math.max(0, (n.getHours() - S().dayFrom - 1) * HOUR); calScrolled = true; } else sc.scrollTop = calRender.top || 0; sc.addEventListener("scroll", function () { calRender.top = sc.scrollTop; }); }
    }
    clock();
  }
  var calRender = { top: 0 };
  function clock() {
    var now = new Date(); $("#tbClock").textContent = hm(now);
    var st = Timer.st; $("#tbMini").textContent = st.running ? (st.mode === "focus" ? "◷ " : "☕ ") + mmss(Timer.remaining()) : "";
    var ht = $("#homeTime"); if (ht) ht.textContent = hm(now);
    if (route === "foco") {
      var rt = $("#ringTime"), rp = $("#ringProg");
      if (rt) rt.textContent = mmss(Timer.remaining());
      if (rp) { var C = 2 * Math.PI * 140; rp.setAttribute("stroke-dashoffset", C * (1 - Math.max(0, Math.min(1, Timer.remaining() / Timer.dur(st.mode))))); }
    }
    if (route === "calendario") { var cn = $("#calNow"); if (cn) cn.style.top = ((now.getHours() * 60 + now.getMinutes() - S().dayFrom * 60) / 60 * HOUR) + "px"; }
    if (aodOn) aodTick();
  }
  function syncLang() { var l = S().lang; if (l && l !== I18N.lang) { I18N.set(l); chrome(); } }

  // ===================== eventos =====================
  function pickSeg(el) { $$("button", el.parentNode).forEach(function (b) { b.classList.toggle("on", b === el); }); }
  document.addEventListener("click", function (e) {
    unlockAudio();
    var el = e.target.closest("[data-action]"); if (!el) return;
    var a = el.getAttribute("data-action"), id = el.getAttribute("data-id");
    if (a === "aod-exit") { aodExit(); return; }
    if (el.tagName === "SELECT" || (el.tagName === "INPUT" && el.type === "file") || a === "vol") return;
    if (el.tagName === "A" && !el.getAttribute("href")) e.preventDefault();
    switch (a) {
      case "aod": aodEnter(); break;
      case "fullscreen": toggleFullscreen(); break;
      case "lofi": Lofi.toggle(); musicUI(); break;
      case "rain": Lofi.setRain(!Lofi.rain); musicUI(); break;
      case "radio": toggleRadio(); break;
      case "lang": I18N.set(el.getAttribute("data-l")); setS({ lang: I18N.lang }); chrome(); render(); break;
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
      case "login": case "signup":
        var em = $("#authEmail").value.trim(), pw = $("#authPw").value;
        if (!em || pw.length < 6) { toast(T("t_cred")); return; }
        el.disabled = true;
        (a === "login" ? Sync.signIn(em, pw).then(function () { toast(T("t_signed_in")); syncLang(); render(); })
          : Sync.signUp(em, pw).then(function (res) {
            if (res === "in") { toast(T("t_created")); Sync.run(); render(); }
            else openModal("<h2>" + T("check_email") + "</h2><p>" + T("check_email_b", { e: esc(em) }) + "</p><button class='btn primary block' data-action='close'>" + T("got_it") + "</button>");
          })).catch(function (err) { toast(/invalid login/i.test(err.message) ? T("t_bad_login") : /not confirmed/i.test(err.message) ? T("t_confirm_first") : err.message, 4500); el.disabled = false; });
        break;
      case "logout": if (confirm(T("t_logout"))) { Sync.signOut(); render(); } break;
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
    if (k === "scene" || k === "petals") applyScene();
    toast(T("t_saved"), 1200);
  });
  document.addEventListener("input", function (e) { if (e.target.getAttribute("data-action") === "vol") Lofi.setVolume(+e.target.value); });
  $("#modal").addEventListener("click", function (e) { if (e.target.id === "modal") closeModal(); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { if (aodOn) aodExit(); else closeModal(); }
    if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    if (e.key === " " && route === "foco") { e.preventDefault(); Timer.st.running ? Timer.pause() : Timer.start(); }
    if (e.key === "r" || e.key === "R") aodOn ? aodExit() : aodEnter();
    if (e.key === "m" || e.key === "M") { Lofi.toggle(); musicUI(); }
  });
  window.addEventListener("hashchange", render);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) { Timer.tick(); Sync.run(); if (aodOn) requestWake(); render(); } });
  window.addEventListener("online", function () { Sync.run(); });

  var lastMin = -1;
  setInterval(function () {
    Timer.tick(); clock();
    var m = new Date().getMinutes();
    if (m !== lastMin) { lastMin = m; checkReminders(); refreshBots(); applyScene(); if (aodOn) aodShift(); }
  }, 500);
  setInterval(function () { Sync.run(); }, 60000);
  if ("serviceWorker" in navigator && location.protocol !== "file:") navigator.serviceWorker.register("sw.js").catch(function (e) { console.warn("sw", e); });

  function applyScene() { var s = S(); Scene.apply(s.scene, s.petals); }
  syncLang(); applyScene(); chrome(); render(); Sync.run();
  if (!Sync.session && !LS.getItem("es.welcomed")) {
    LS.setItem("es.welcomed", "1");
    openModal('<div class="hero" style="margin-bottom:10px">' + botSVG("happy") + '<div class="bubble">' + T("welcome") + "</div></div><p>" + T("welcome_b") + '</p><p class="small muted">' + T("welcome_c") + "</p>" +
      '<div class="seg" style="margin-bottom:14px">' + I18N.langs.map(function (l) { return '<button class="' + (I18N.lang === l[0] ? "on" : "") + '" data-action="lang" data-l="' + l[0] + '">' + l[1] + "</button>"; }).join("") + "</div>" +
      '<button class="btn primary block" data-action="close">' + T("lets_go") + "</button>");
  }
})();
