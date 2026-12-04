/* Estudio — app personal de estudio. Sin dependencias; compatible con Safari de iOS 15. */
(function () {
  "use strict";

  // ===================== utilidades =====================
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var LS = window.localStorage;
  var CFG = window.ESTUDIO_CONFIG || {};
  var DAYS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
  var DAYS_LONG = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
  var COLORS = ["#f6b4c8", "#b9a8ff", "#86e3c8", "#f5c97a", "#ff9f9f", "#9fd0ff", "#ffcfa8", "#d7c4ff"];

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function uid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    var b = new Uint8Array(16); crypto.getRandomValues(b);
    b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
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
  function longDate(d) {
    try { return d.toLocaleDateString("es-CO", { weekday: "long", day: "numeric", month: "long" }); }
    catch (e) { return DAYS_LONG[d.getDay()] + " " + d.getDate(); }
  }
  function relDay(k) {
    var t = dkey(), diff = Math.round((parseDay(k) - parseDay(t)) / 864e5);
    if (diff === 0) return "Hoy"; if (diff === 1) return "Mañana"; if (diff === -1) return "Ayer";
    if (diff > 1 && diff < 7) return DAYS_LONG[parseDay(k).getDay()];
    var d = parseDay(k); return d.getDate() + "/" + (d.getMonth() + 1);
  }
  function toast(msg, ms) {
    var t = $("#toast"); t.textContent = msg; t.classList.remove("hidden");
    clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.add("hidden"); }, ms || 2600);
  }

  // íconos de línea propios (24x24, trazo 1.6)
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
    link: '<path d="M9 6 H6.5 A2.5 2.5 0 0 0 4 8.5 V17.5 A2.5 2.5 0 0 0 6.5 20 H15.5 A2.5 2.5 0 0 0 18 17.5 V15"/><path d="M13 4 H20 V11"/><path d="M20 4 L11 13"/>'
  };
  function icon(n, cls) { return '<svg class="icon ' + (cls || "") + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICON[n] + "</svg>"; }
  Array.prototype.forEach.call(document.querySelectorAll("[data-icon]"), function (el) { el.innerHTML = icon(el.getAttribute("data-icon")); });

  // ===================== almacenamiento local =====================
  // Todo es un "item": {id, kind, data, deleted, updated_at}. Se guarda local y se sincroniza.
  var Store = {
    items: JSON.parse(LS.getItem("es.items") || "{}"),
    dirty: JSON.parse(LS.getItem("es.dirty") || "{}"),
    save: function () { LS.setItem("es.items", JSON.stringify(this.items)); LS.setItem("es.dirty", JSON.stringify(this.dirty)); },
    list: function (kind) {
      var out = [], it = this.items;
      Object.keys(it).forEach(function (k) { if (it[k].kind === kind && !it[k].deleted) out.push(it[k]); });
      return out;
    },
    get: function (id) { var x = this.items[id]; return x && !x.deleted ? x : null; },
    put: function (kind, data, id) {
      id = id || uid();
      this.items[id] = { id: id, kind: kind, data: data, deleted: false, updated_at: new Date().toISOString() };
      this.dirty[id] = 1; this.save(); Sync.soon(); return this.items[id];
    },
    patch: function (id, changes) {
      var x = this.items[id]; if (!x) return;
      var d = Object.assign({}, x.data, changes); return this.put(x.kind, d, id);
    },
    remove: function (id) {
      var x = this.items[id]; if (!x) return;
      x.deleted = true; x.updated_at = new Date().toISOString(); this.dirty[id] = 1; this.save(); Sync.soon();
    }
  };

  // Ajustes: un solo item con id fijo, igual en todos los dispositivos.
  var SETTINGS_ID = "00000000-0000-4000-8000-000000000001";
  var DEFAULTS = { focus: 25, short: 5, long: 15, longEvery: 4, autoBreak: true, remindClass: 10, remindTask: 60, name: "", sound: true, goal: 8, scene: "auto", petals: true, aodStyle: "paisaje" };
  function S() { var x = Store.get(SETTINGS_ID); return Object.assign({}, DEFAULTS, x ? x.data : {}); }
  function setS(ch) { Store.put("setting", Object.assign(S(), ch), SETTINGS_ID); }

  // ===================== sincronización con Supabase =====================
  var Sync = {
    session: JSON.parse(LS.getItem("es.session") || "null"),
    lastPull: LS.getItem("es.lastPull") || "1970-01-01T00:00:00Z",
    busy: false, timer: null,
    setDot: function (st) { var d = $("#syncDot"); if (d) d.className = "sync-dot " + (st || ""); },
    headers: function (auth) {
      var h = { apikey: CFG.supabaseKey, "Content-Type": "application/json" };
      if (auth && this.session) h.Authorization = "Bearer " + this.session.access_token;
      return h;
    },
    auth: function (path, body) {
      return fetch(CFG.supabaseUrl + "/auth/v1/" + path, { method: "POST", headers: this.headers(false), body: JSON.stringify(body) })
        .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.msg || j.error_description || j.message || "Error " + r.status); return j; }); });
    },
    keep: function (j) {
      this.session = { access_token: j.access_token, refresh_token: j.refresh_token, expires_at: Date.now() + (j.expires_in || 3600) * 1000, user: { id: j.user.id, email: j.user.email } };
      LS.setItem("es.session", JSON.stringify(this.session));
    },
    signUp: function (email, pw) {
      var self = this;
      return this.auth("signup", { email: email, password: pw }).then(function (j) {
        if (j.access_token) { self.keep(j); return "in"; }
        return "confirm";
      });
    },
    signIn: function (email, pw) {
      var self = this;
      return this.auth("token?grant_type=password", { email: email, password: pw }).then(function (j) { self.keep(j); self.lastPull = "1970-01-01T00:00:00Z"; return self.run(); });
    },
    signOut: function () { this.session = null; LS.removeItem("es.session"); this.setDot(""); },
    refresh: function () {
      var self = this;
      if (!this.session) return Promise.reject(new Error("sin sesión"));
      if (this.session.expires_at - Date.now() > 60000) return Promise.resolve();
      return this.auth("token?grant_type=refresh_token", { refresh_token: this.session.refresh_token })
        .then(function (j) { self.keep(j); })
        .catch(function (e) { if (/invalid|not found|revoked/i.test(e.message)) self.signOut(); throw e; });
    },
    soon: function () { var self = this; clearTimeout(this.timer); this.timer = setTimeout(function () { self.run(); }, 1500); },
    run: function () {
      var self = this;
      if (!this.session || !CFG.supabaseUrl || this.busy || !navigator.onLine) return Promise.resolve();
      this.busy = true; this.setDot("busy");
      var uidv = this.session.user.id;
      return this.refresh().then(function () {
        // 1) subir cambios locales
        var ids = Object.keys(Store.dirty);
        if (!ids.length) return;
        var rows = ids.map(function (id) { var x = Store.items[id]; return { id: id, user_id: uidv, kind: x.kind, data: x.data, deleted: !!x.deleted, updated_at: x.updated_at }; });
        var h = self.headers(true); h.Prefer = "resolution=merge-duplicates,return=minimal";
        return fetch(CFG.supabaseUrl + "/rest/v1/items?on_conflict=user_id,id", { method: "POST", headers: h, body: JSON.stringify(rows) })
          .then(function (r) { if (!r.ok) return r.text().then(function (t) { throw new Error(t); }); ids.forEach(function (id) { delete Store.dirty[id]; }); Store.save(); });
      }).then(function () {
        // 2) bajar cambios de otros dispositivos (margen de 10 min por relojes desfasados)
        var since = new Date(new Date(self.lastPull).getTime() - 600000).toISOString();
        return fetch(CFG.supabaseUrl + "/rest/v1/items?select=*&updated_at=gt." + encodeURIComponent(since) + "&order=updated_at.asc&limit=5000", { headers: self.headers(true) })
          .then(function (r) { if (!r.ok) return r.text().then(function (t) { throw new Error(t); }); return r.json(); });
      }).then(function (rows) {
        var changed = false, max = self.lastPull;
        rows.forEach(function (r) {
          var l = Store.items[r.id];
          if (!Store.dirty[r.id] && (!l || new Date(r.updated_at) > new Date(l.updated_at))) {
            Store.items[r.id] = { id: r.id, kind: r.kind, data: r.data, deleted: r.deleted, updated_at: r.updated_at }; changed = true;
          }
          if (r.updated_at > max) max = r.updated_at;
        });
        self.lastPull = max; LS.setItem("es.lastPull", max); Store.save();
        self.busy = false; self.setDot("ok");
        if (changed) render();
      }).catch(function (e) {
        self.busy = false; self.setDot(self.session ? "err" : ""); console.warn("sync", e);
      });
    }
  };

  // ===================== sonido / vibración / notificaciones =====================
  var audioCtx = null;
  function unlockAudio() {
    if (audioCtx) return;
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { }
  }
  function chime(kind) {
    if (!S().sound || !audioCtx) return;
    var notes = kind === "break" ? [523, 659, 784, 1047] : [784, 659, 523];
    notes.forEach(function (f, i) {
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
    if (navigator.serviceWorker && navigator.serviceWorker.ready) {
      navigator.serviceWorker.ready.then(function (r) { r.showNotification(title, opts); }).catch(function () { new Notification(title, opts); });
    } else { try { new Notification(title, opts); } catch (e) { toast(title + " — " + body, 5000); } }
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
      '<ellipse cx="60" cy="112" rx="28" ry="4" fill="#000" opacity=".35"/>' +
      '<g class="body">' +
      '<line x1="60" y1="22" x2="60" y2="11" stroke="#8c7bff" stroke-width="3" stroke-linecap="round"/>' +
      '<g class="antenna-tip" transform="translate(60 8)">' + [0, 72, 144, 216, 288].map(function (a) { return '<ellipse cx="0" cy="-4.2" rx="3.2" ry="4.4" fill="#ffd9e4" transform="rotate(' + a + ')"/>'; }).join("") + '<circle r="2" fill="#e0607e"/></g>' +
      '<rect x="16" y="22" width="88" height="72" rx="26" fill="url(#bg1)"/>' +
      '<rect x="26" y="33" width="68" height="48" rx="16" fill="#120f24"/>' +
      '<g class="eyes-normal"><rect class="eye" x="40" y="47" width="10" height="14" rx="5" fill="#ffe6ee"/><rect class="eye" x="70" y="47" width="10" height="14" rx="5" fill="#ffe6ee"/></g>' +
      '<g class="eyes-happy" fill="none" stroke="#86e3c8" stroke-width="4" stroke-linecap="round"><path d="M39 57 l6 -7 l6 7"/><path d="M69 57 l6 -7 l6 7"/></g>' +
      '<g class="eyes-focus" stroke="#ffe6ee" stroke-width="4" stroke-linecap="round"><line x1="38" y1="54" x2="52" y2="52"/><line x1="68" y1="52" x2="82" y2="54"/></g>' +
      '<g class="eyes-sleep" fill="none" stroke="#8a96ab" stroke-width="3.5" stroke-linecap="round"><path d="M39 52 q6 6 12 0"/><path d="M69 52 q6 6 12 0"/></g>' +
      '<path class="mouth-normal" d="M52 68 q8 5 16 0" fill="none" stroke="#f6a8c0" stroke-width="3" stroke-linecap="round"/>' +
      '<path class="mouth-happy" d="M50 66 q10 10 20 0 z" fill="#f6a8c0"/>' +
      '<g class="headset"><path d="M14 58 q0 -46 46 -46 q46 0 46 46" fill="none" stroke="#e8edf6" stroke-width="4"/><rect x="8" y="50" width="12" height="22" rx="5" fill="#e8edf6"/><rect x="100" y="50" width="12" height="22" rx="5" fill="#e8edf6"/></g>' +
      '<rect x="8" y="52" width="8" height="16" rx="4" fill="#6f5fe0"/><rect x="104" y="52" width="8" height="16" rx="4" fill="#6f5fe0"/>' +
      '</g>' +
      '<g class="zzz" fill="#8a96ab" font-size="14" font-weight="700"><text x="96" y="20">z</text><text x="106" y="10">z</text></g>' +
      "</svg>";
  }
  var botMood = null; // estado temporal (p.ej. "happy" tras completar algo)
  function currentBotState() {
    if (botMood) return botMood;
    if (Timer.st.running && Timer.st.mode === "focus") return "focus";
    var h = new Date().getHours();
    if (h >= 23 || h < 6) return "sleep";
    return "";
  }
  function celebrate() {
    botMood = "happy"; refreshBots();
    clearTimeout(celebrate._t); celebrate._t = setTimeout(function () { botMood = null; refreshBots(); }, 2600);
  }
  function refreshBots() {
    var st = currentBotState();
    Array.prototype.forEach.call(document.querySelectorAll(".bot"), function (b) { b.setAttribute("class", "bot " + st); });
  }
  function botLine() {
    var h = new Date().getHours(), name = S().name ? ", " + S().name : "";
    var late = tasksLate().length, today = tasksToday().length, nc = nextClass();
    if (Timer.st.running && Timer.st.mode === "focus") return "Modo foco activado. Yo vigilo el tiempo, tú concéntrate.";
    if (h >= 23 || h < 6) return "Ya es tarde" + name + "… dormir también es estudiar. Zzz";
    if (late) return "Ojo" + name + ": tienes " + late + " tarea" + (late > 1 ? "s" : "") + " atrasada" + (late > 1 ? "s" : "") + ". ¿Empezamos por una?";
    if (nc && nc.inMin <= 60) return "Tu clase de " + esc(nc.c.data.name) + " empieza en " + nc.inMin + " min.";
    if (today) return "Hoy tienes " + today + " entrega" + (today > 1 ? "s" : "") + ". Un pomodoro a la vez 💪";
    var p = pomosToday();
    if (p >= S().goal) return "¡Meta del día cumplida! " + p + " pomodoros. Eres una máquina.";
    var greet = h < 12 ? "¡Buenos días" : h < 19 ? "¡Buenas tardes" : "¡Buenas noches";
    return greet + name + "! " + (p ? "Llevas " + p + " pomodoro" + (p > 1 ? "s" : "") + " hoy." : "¿Arrancamos un pomodoro?");
  }

  // ===================== consultas =====================
  function tasks() { return Store.list("task"); }
  function taskDueMs(t) { return t.data.due ? parseDay(t.data.due).getTime() + toMin(t.data.time || "23:59") * 60000 : Infinity; }
  function tasksOpen() { return tasks().filter(function (t) { return !t.data.done; }).sort(function (a, b) { return taskDueMs(a) - taskDueMs(b) || (b.data.prio || 1) - (a.data.prio || 1); }); }
  function tasksLate() { var n = Date.now(); return tasksOpen().filter(function (t) { return taskDueMs(t) < n; }); }
  function tasksToday() { var k = dkey(), n = Date.now(); return tasksOpen().filter(function (t) { return t.data.due === k && taskDueMs(t) >= n; }); }
  function classes() { return Store.list("class").sort(function (a, b) { return a.data.day - b.data.day || toMin(a.data.start) - toMin(b.data.start); }); }
  function nextClass() {
    var now = new Date(), nowMin = now.getHours() * 60 + now.getMinutes(), best = null;
    classes().forEach(function (c) {
      var dd = (c.data.day - now.getDay() + 7) % 7, st = toMin(c.data.start), en = toMin(c.data.end);
      if (dd === 0 && en <= nowMin) dd = 7;
      var inMin = dd * 1440 + st - nowMin;
      if (!best || inMin < best.inMin) best = { c: c, inMin: inMin, now: dd === 0 && st <= nowMin && en > nowMin };
    });
    return best;
  }
  function sessions() { return Store.list("session"); }
  function pomosOn(k) { return sessions().filter(function (s) { return s.data.day === k && s.data.mode === "focus"; }).length; }
  function pomosToday() { return pomosOn(dkey()); }
  function minutesOn(k) { return sessions().reduce(function (a, s) { return a + (s.data.day === k && s.data.mode === "focus" ? s.data.minutes : 0); }, 0); }
  function habits() { return Store.list("habit").sort(function (a, b) { return (a.data.order || 0) - (b.data.order || 0); }); }
  function streak(h) {
    var log = h.data.log || {}, d = new Date(), n = 0;
    if (!log[dkey(d)]) d = addDays(d, -1);
    while (log[dkey(d)]) { n++; d = addDays(d, -1); }
    return n;
  }
  function studyStreak() {
    var d = new Date(), n = 0; if (!pomosOn(dkey(d))) d = addDays(d, -1);
    while (pomosOn(dkey(d))) { n++; d = addDays(d, -1); }
    return n;
  }

  // ===================== pomodoro =====================
  var Timer = {
    st: JSON.parse(LS.getItem("es.timer") || "null") || { mode: "focus", running: false, endAt: 0, left: 0, count: 0, taskId: "" },
    save: function () { LS.setItem("es.timer", JSON.stringify(this.st)); },
    dur: function (m) { var s = S(); return (m === "focus" ? s.focus : m === "short" ? s.short : s.long) * 60000; },
    remaining: function () { return this.st.running ? this.st.endAt - Date.now() : (this.st.left || this.dur(this.st.mode)); },
    start: function () { unlockAudio(); this.st.endAt = Date.now() + this.remaining(); this.st.running = true; this.st.startedAt = this.st.startedAt || Date.now(); this.save(); askNotify(); render(); refreshBots(); },
    pause: function () { this.st.left = this.remaining(); this.st.running = false; this.save(); render(); refreshBots(); },
    reset: function () { this.st.running = false; this.st.left = 0; this.st.startedAt = 0; this.save(); render(); refreshBots(); },
    setMode: function (m) { this.st.mode = m; this.st.running = false; this.st.left = 0; this.st.startedAt = 0; this.save(); render(); refreshBots(); },
    skip: function () { this.finish(true); },
    finish: function (skipped) {
      var m = this.st.mode, s = S();
      if (m === "focus" && !skipped) {
        var t = this.st.taskId ? Store.get(this.st.taskId) : null;
        Store.put("session", { day: dkey(), at: new Date().toISOString(), minutes: s.focus, mode: "focus", taskId: this.st.taskId || "", subject: t ? t.data.subject || "" : "" });
        this.st.count = (this.st.count || 0) + 1;
        chime("break"); notify("¡Pomodoro completado! 🎉", "Toma un descanso. Llevas " + pomosToday() + " hoy.");
        celebrate(); if (pomosToday() === s.goal) confetti();
      } else if (!skipped) { chime("focus"); notify("Descanso terminado", "¡A enfocarse otra vez!"); }
      var next = m === "focus" ? (this.st.count % s.longEvery === 0 ? "long" : "short") : "focus";
      this.st.mode = next; this.st.left = 0; this.st.startedAt = 0;
      this.st.running = !!(s.autoBreak && !skipped && (next !== "focus" || false));
      if (this.st.running) this.st.endAt = Date.now() + this.dur(next);
      this.save(); render(); refreshBots();
    },
    tick: function () { if (this.st.running && this.remaining() <= 0) this.finish(false); }
  };
  function askNotify() {
    if ("Notification" in window && Notification.permission === "default") { try { Notification.requestPermission(); } catch (e) { } }
  }

  // ===================== recordatorios =====================
  var notified = JSON.parse(LS.getItem("es.notified") || "{}");
  function checkReminders() {
    var s = S(), now = new Date(), nowMs = now.getTime(), k = dkey(now);
    var nc = nextClass();
    if (nc && !nc.now && nc.inMin > 0 && nc.inMin <= s.remindClass) {
      var key = "c" + nc.c.id + k;
      if (!notified[key]) { notified[key] = 1; notify("Clase en " + nc.inMin + " min", nc.c.data.name + (nc.c.data.room ? " · " + nc.c.data.room : "")); }
    }
    tasksOpen().forEach(function (t) {
      var left = (taskDueMs(t) - nowMs) / 60000;
      if (left > 0 && left <= s.remindTask) {
        var key2 = "t" + t.id + t.data.due + t.data.time;
        if (!notified[key2]) { notified[key2] = 1; notify("Entrega pronto: " + t.data.title, "Vence " + (t.data.time ? "a las " + t.data.time : "hoy")); }
      }
    });
    LS.setItem("es.notified", JSON.stringify(notified));
  }

  // ===================== enlaces a Google Calendar / .ics =====================
  function gcalLink(t) {
    var d = parseDay(t.data.due), st = t.data.time || "08:00", ymd = t.data.due.replace(/-/g, "");
    var s = ymd + "T" + st.replace(":", "") + "00";
    var endD = new Date(d.getTime() + toMin(st) * 60000 + 30 * 60000);
    var e = dkey(endD).replace(/-/g, "") + "T" + pad(endD.getHours()) + pad(endD.getMinutes()) + "00";
    return "https://calendar.google.com/calendar/render?action=TEMPLATE&text=" + encodeURIComponent("📚 " + t.data.title) +
      "&dates=" + s + "/" + e + "&details=" + encodeURIComponent((t.data.subject ? "Materia: " + t.data.subject + "\n" : "") + (t.data.notes || ""));
  }
  function exportICS() {
    var lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Estudio//ES"], today = new Date(), byday = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];
    classes().forEach(function (c) {
      var first = addDays(today, (c.data.day - today.getDay() + 7) % 7), ymd = dkey(first).replace(/-/g, "");
      lines.push("BEGIN:VEVENT", "UID:" + c.id + "@estudio", "DTSTAMP:" + ymd + "T000000",
        "DTSTART:" + ymd + "T" + c.data.start.replace(":", "") + "00", "DTEND:" + ymd + "T" + c.data.end.replace(":", "") + "00",
        "RRULE:FREQ=WEEKLY;BYDAY=" + byday[c.data.day], "SUMMARY:" + c.data.name.replace(/[,;\n]/g, " "),
        c.data.room ? "LOCATION:" + c.data.room.replace(/[,;\n]/g, " ") : "", "BEGIN:VALARM", "TRIGGER:-PT" + S().remindClass + "M", "ACTION:DISPLAY", "DESCRIPTION:Clase", "END:VALARM", "END:VEVENT");
    });
    lines.push("END:VCALENDAR");
    download("horario.ics", lines.filter(Boolean).join("\r\n"), "text/calendar");
  }
  function download(name, text, type) {
    var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: type })); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  // ===================== vistas =====================
  var route = "inicio", taskFilter = "semanas";
  var views = {};

  views.inicio = function () {
    var now = new Date(), nc = nextClass(), open = tasksOpen().slice(0, 5), p = pomosToday(), s = S();
    var hb = habits(), hdone = hb.filter(function (h) { return (h.data.log || {})[dkey()]; }).length;
    return '<div class="grid g3">' +
      '<div class="card glow"><div class="hero"><div class="bot-wrap">' + botSVG(currentBotState()) + '</div><div class="bubble"><div class="prompt"><b>bit</b>@estudio:~$</div>' + botLine() + '<span class="caret"></span></div></div></div>' +
      '<div class="card hero-clock"><div class="kicker">Hoy · ' + Scene.phaseFor(now.getHours()) + '</div><div class="big-time" id="homeTime">' + hm(now) + '</div><div class="big-date">' + esc(longDate(now)) + "</div>" +
      '<div style="margin-top:12px" class="small muted">' + (nc ? (nc.now ? "Ahora: <b style='color:var(--text)'>" + esc(nc.c.data.name) + "</b> hasta " + nc.c.data.end : "Próxima clase: <b style='color:var(--text)'>" + esc(nc.c.data.name) + "</b> · " + (nc.inMin < 1440 ? "en " + (nc.inMin >= 60 ? Math.floor(nc.inMin / 60) + " h " : "") + (nc.inMin % 60) + " min" : DAYS_LONG[nc.c.data.day] + " " + nc.c.data.start)) : "Sin clases registradas") + "</div></div>" +
      '<div class="card"><h2>hoy</h2><div class="stats-row">' +
      '<div class="stat"><b>' + p + "<small class='muted' style='font-size:14px'>/" + s.goal + '</small></b><span>pomodoros</span></div>' +
      '<div class="stat"><b>' + minutesOn(dkey()) + '</b><span>min foco</span></div>' +
      '<div class="stat"><b>' + studyStreak() + '🔥</b><span>racha</span></div></div>' +
      '<div class="small muted" style="margin-top:10px">Hábitos: ' + hdone + "/" + hb.length + "</div></div>" +
      "</div>" +
      '<div class="tiles" style="margin:14px 0">' +
      '<a class="card tile" href="#foco"><span class="ti">' + icon("focus") + '</span><div><div class="tt">Pomodoro</div><div class="small muted">' + (Timer.st.running ? mmss(Timer.remaining()) + " corriendo" : "Empezar foco") + "</div></div></a>" +
      '<a class="card tile" data-action="aod"><span class="ti">' + icon("clock") + '</span><div><div class="tt">Modo reloj</div><div class="small muted">Siempre encendido</div></div></a>' +
      '<a class="card tile" data-action="new-task"><span class="ti">' + icon("plus") + '</span><div><div class="tt">Nueva tarea</div><div class="small muted">Con fecha de entrega</div></div></a>' +
      '<a class="card tile" href="#habitos"><span class="ti">' + icon("spark") + '</span><div><div class="tt">Hábitos</div><div class="small muted">' + hdone + " de " + hb.length + " hoy</div></div></a></div>" +
      '<div class="card"><div class="row"><h2 style="margin:0">próximas entregas</h2><span class="spacer"></span><a class="btn ghost small" href="#tareas">Ver todas</a></div><div class="list" style="margin-top:10px">' +
      (open.length ? open.map(taskRow).join("") : '<div class="empty">Nada pendiente. Disfruta el paisaje.</div>') + "</div></div>" + gitLog();
  };
  function gitLog() {
    var k = dkey(), ev = [];
    sessions().forEach(function (x) { if (x.data.day === k && x.data.mode === "focus") ev.push({ at: x.data.at, id: x.id, msg: "focus(" + (x.data.subject || "general").toLowerCase() + "): pomodoro de " + x.data.minutes + " min" }); });
    tasks().forEach(function (t) { if (t.data.done && (t.data.doneAt || "").slice(0, 10) === k) ev.push({ at: t.data.doneAt, id: t.id, msg: "feat(tareas): " + t.data.title }); });
    habits().forEach(function (h) { if ((h.data.log || {})[k]) ev.push({ at: h.updated_at, id: h.id, msg: "chore(hábito): " + h.data.name }); });
    ev.sort(function (a, b) { return (b.at || "").localeCompare(a.at || ""); });
    return '<div class="card" style="margin-top:16px"><h2>git log --today</h2><div class="log">' +
      (ev.length ? ev.slice(0, 8).map(function (e) {
        var d = new Date(e.at); return '<div><span class="h">' + e.id.slice(0, 7) + '</span> <span class="m">' + (isNaN(d) ? "" : hm(d)) + '</span> <span class="a">' + esc(e.msg) + "</span></div>";
      }).join("") : '<div class="m">nada en el registro todavía · haz tu primer commit con un pomodoro</div>') + "</div></div>";
  }

  function taskRow(t) {
    var d = t.data, cls = d.done ? "done" : "", now = Date.now(), due = taskDueMs(t);
    if (!d.done && due < now) cls += " late"; else if (!d.done && d.due === dkey()) cls += " today";
    var when = d.due ? relDay(d.due) + (d.time ? " " + d.time : "") : "Sin fecha";
    return '<div class="item ' + cls + '" style="border-left-color:' + (cls.indexOf("late") >= 0 || cls.indexOf("today") >= 0 ? "" : subjColor(d.subject)) + '">' +
      '<button class="check ' + (d.done ? "on" : "") + '" data-action="toggle-task" data-id="' + t.id + '" aria-label="Completar">✓</button>' +
      '<div class="grow" data-action="edit-task" data-id="' + t.id + '"><div class="t">' + esc(d.title) + "</div>" +
      '<div class="s"><span class="prio-' + (d.prio || 1) + '">' + "●".repeat(d.prio || 1) + "</span> " + esc(when) +
      (d.subject ? ' · <span style="color:' + subjColor(d.subject) + '">' + esc(d.subject) + "</span>" : "") + (d.points ? " · " + d.points + " pts" : "") + "</div></div>" +
      (d.url ? '<a class="btn ghost small" href="' + esc(d.url) + '" target="_blank" rel="noopener" title="Abrir en Canvas">' + icon("link") + '</a>' : "") +
      (d.done ? "" : '<button class="btn ghost small" data-action="focus-task" data-id="' + t.id + '" title="Pomodoro con esta tarea">' + icon("focus") + '</button>') + "</div>";
  }
  function subjColor(s) {
    if (!s) return "transparent";
    var c = classes().filter(function (x) { return x.data.name === s; })[0]; if (c) return c.data.color;
    var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return COLORS[h % COLORS.length];
  }
  // lunes de la semana de una fecha "YYYY-MM-DD"
  function weekStart(k) { var d = parseDay(k), wd = (d.getDay() + 6) % 7; return addDays(d, -wd); }
  function weekGroups(list) {
    var MES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
    var groups = {}, order = [], thisWeek = dkey(weekStart(dkey()));
    list.forEach(function (t) {
      var key = t.data.due ? dkey(weekStart(t.data.due)) : "zz";
      if (!groups[key]) { groups[key] = []; order.push(key); } groups[key].push(t);
    });
    order.sort();
    return order.map(function (key) {
      var items = groups[key], pts = items.reduce(function (a, t) { return a + (t.data.points || 0); }, 0), title;
      if (key === "zz") title = "Sin fecha";
      else {
        var a = parseDay(key), b = addDays(a, 6), diff = Math.round((a - parseDay(thisWeek)) / 6048e5);
        title = (diff === 0 ? "Esta semana" : diff === 1 ? "Próxima semana" : diff < 0 ? "Atrasadas" : "En " + diff + " semanas") +
          ' <span class="wk-range">' + a.getDate() + " " + MES[a.getMonth()] + " – " + b.getDate() + " " + MES[b.getMonth()] + "</span>";
      }
      // dentro de la semana: por día
      var byDay = {}, days = [];
      items.forEach(function (t) { var dk = t.data.due || ""; if (!byDay[dk]) { byDay[dk] = []; days.push(dk); } byDay[dk].push(t); });
      days.sort();
      var subj = {}; items.forEach(function (t) { if (t.data.subject) subj[t.data.subject] = (subj[t.data.subject] || 0) + 1; });
      return '<section class="week-group"><div class="wk-head"><h3>' + title + '</h3><span class="wk-meta">' + items.length + " tarea" + (items.length > 1 ? "s" : "") + (pts ? " · " + pts + " pts" : "") + "</span></div>" +
        '<div class="row wrap" style="margin:0 0 10px">' + Object.keys(subj).map(function (s) { return '<span class="chip" style="color:' + subjColor(s) + '">● ' + esc(s) + " " + subj[s] + "</span>"; }).join("") + "</div>" +
        days.map(function (dk) {
          return '<div class="day-label">' + (dk ? esc(relDay(dk)) + " · " + DAYS_LONG[parseDay(dk).getDay()].toLowerCase() + " " + parseDay(dk).getDate() : "") + '</div><div class="list">' +
            byDay[dk].sort(function (x, y) { return (x.data.subject || "").localeCompare(y.data.subject || "") || (y.data.prio || 1) - (x.data.prio || 1); }).map(taskRow).join("") + "</div>";
        }).join("") + "</section>";
    }).join("");
  }

  views.foco = function () {
    var st = Timer.st, total = Timer.dur(st.mode), left = Timer.remaining(), frac = Math.max(0, Math.min(1, left / total));
    var C = 2 * Math.PI * 140, s = S(), t = st.taskId ? Store.get(st.taskId) : null;
    var dots = ""; for (var i = 0; i < s.longEvery; i++) dots += "<i class='" + (i < (st.count % s.longEvery) ? "on" : "") + "'></i>";
    var label = st.mode === "focus" ? "Foco" : st.mode === "short" ? "Descanso" : "Descanso largo";
    var opts = tasksOpen().map(function (x) { return '<option value="' + x.id + '"' + (x.id === st.taskId ? " selected" : "") + ">" + esc(x.data.title) + "</option>"; }).join("");
    return '<div class="pomo">' +
      '<div class="seg" style="width:100%;max-width:420px">' +
      ["focus", "short", "long"].map(function (m) { return '<button class="' + (st.mode === m ? "on" : "") + '" data-action="mode" data-m="' + m + '">' + (m === "focus" ? "Foco " + s.focus : m === "short" ? "Corto " + s.short : "Largo " + s.long) + "</button>"; }).join("") + "</div>" +
      '<div class="ring ' + (st.mode !== "focus" ? "brk" : "") + '"><svg viewBox="0 0 300 300"><defs>' +
      '<linearGradient id="g1"><stop offset="0" stop-color="#ffd0dd"/><stop offset=".5" stop-color="#f6a8c0"/><stop offset="1" stop-color="#b9a8ff"/></linearGradient>' +
      '<linearGradient id="g2"><stop offset="0" stop-color="#86e3c8"/><stop offset="1" stop-color="#9fd0ff"/></linearGradient></defs>' +
      '<circle class="track" cx="150" cy="150" r="140" fill="none" stroke-width="14"/>' +
      '<circle class="prog" id="ringProg" cx="150" cy="150" r="140" fill="none" stroke-width="14" stroke-dasharray="' + C + '" stroke-dashoffset="' + (C * (1 - frac)) + '"/></svg>' +
      '<div class="ring-center"><div style="width:64px;margin-bottom:2px">' + botSVG(currentBotState()) + '</div><div class="ring-time" id="ringTime">' + mmss(left) + '</div><div class="ring-label">' + label + '</div><div class="dots">' + dots + "</div></div></div>" +
      '<div class="ctrls">' + (st.running ? '<button class="btn violet" data-action="pause">❚❚ Pausa</button>' : '<button class="btn primary" data-action="start">▶ ' + (left < total ? "Seguir" : "Empezar") + "</button>") +
      '<button class="btn ghost" data-action="reset">↺</button><button class="btn ghost" data-action="skip">⏭</button></div>' +
      '<div class="card" style="width:100%;max-width:420px"><label class="f" style="margin-top:0">Trabajando en</label><select data-action="pick-task"><option value="">— Sin tarea —</option>' + opts + "</select>" +
      (t ? '<div class="small muted" style="margin-top:8px">' + esc(t.data.subject || "") + "</div>" : "") +
      '<div class="row" style="margin-top:12px"><span class="small muted">Hoy: <b style="color:var(--text)">' + pomosToday() + "</b> pomodoros · " + minutesOn(dkey()) + ' min</span><span class="spacer"></span><button class="btn ghost small" data-action="aod">◐ Pantalla reloj</button></div></div>' +
      '<div class="card music" style="width:100%;max-width:420px"><div class="row"><h2 style="margin:0">lofi.play()</h2><span class="spacer"></span><span class="eq' + (Lofi.playing ? " on" : "") + '" id="eq"><i></i><i></i><i></i><i></i></span></div>' +
      '<div class="row wrap" style="margin-top:12px"><button id="btnLofi" class="btn ' + (Lofi.playing ? "violet" : "primary") + '" data-action="lofi">' + (Lofi.playing ? "❚❚ Pausar lofi" : "▶ Lofi de Bit") + '</button>' +
      '<button id="btnRain" class="btn ghost' + (Lofi.rain ? " on" : "") + '" data-action="rain">🌧 Lluvia</button><button class="btn ghost" data-action="radio">📻 Radio</button></div>' +
      '<div class="row" style="margin-top:12px"><span class="small muted">Vol</span><input type="range" min="0" max="1" step="0.05" value="' + Lofi.volume + '" data-action="vol" style="flex:1"></div>' +
      '<p class="small muted" style="margin:8px 0 0">Bit compone lofi en vivo, sin internet. "Radio" abre Lofi Girl (necesita internet).</p></div>' +
      "</div>";
  };

  views.tareas = function () {
    var all = tasks(), k = dkey(), body, open = tasksOpen();
    if (taskFilter === "semanas") body = open.length ? weekGroups(open) : '<div class="empty">Nada pendiente. Disfruta el paisaje.</div>';
    else if (taskFilter === "hoy") { var l = open.filter(function (t) { return t.data.due && t.data.due <= k; }); body = l.length ? '<div class="list">' + l.map(taskRow).join("") + "</div>" : '<div class="empty">Nada para hoy.</div>'; }
    else if (taskFilter === "materias") {
      var by = {}; open.forEach(function (t) { var s = t.data.subject || "Sin materia"; (by[s] = by[s] || []).push(t); });
      body = Object.keys(by).sort().map(function (s) {
        var pts = by[s].reduce(function (a, t) { return a + (t.data.points || 0); }, 0);
        return '<section class="week-group"><div class="wk-head"><h3 style="color:' + subjColor(s) + '">' + esc(s) + '</h3><span class="wk-meta">' + by[s].length + " pendiente" + (by[s].length > 1 ? "s" : "") + (pts ? " · " + pts + " pts" : "") + '</span></div><div class="list">' + by[s].map(taskRow).join("") + "</div></section>";
      }).join("") || '<div class="empty">Nada pendiente.</div>';
    } else {
      var h = all.filter(function (t) { return t.data.done; }).sort(function (a, b) { return (b.data.doneAt || "").localeCompare(a.data.doneAt || ""); }).slice(0, 60);
      body = h.length ? '<div class="list">' + h.map(taskRow).join("") + "</div>" : '<div class="empty">Aún no completas tareas.</div>';
    }
    return '<div class="row"><h1><span class="path">~/estudio/tareas</span>Tareas</h1><span class="spacer"></span><span class="chip ' + (tasksLate().length ? "on" : "") + '">' + tasksLate().length + " atrasadas</span></div>" +
      '<div class="seg" style="margin-bottom:18px">' + [["semanas", "Por semana"], ["hoy", "Hoy"], ["materias", "Por materia"], ["hechas", "Hechas"]].map(function (f) {
        return '<button class="' + (taskFilter === f[0] ? "on" : "") + '" data-action="filter" data-f="' + f[0] + '">' + f[1] + "</button>";
      }).join("") + "</div>" + body +
      '<button class="fab" data-action="new-task" aria-label="Nueva tarea">＋</button>';
  };

  views.horario = function () {
    var cs = classes(), today = new Date().getDay(), order = [1, 2, 3, 4, 5, 6, 0];
    var todays = cs.filter(function (c) { return c.data.day === today; });
    return '<div class="row"><h1><span class="path">~/estudio/horario</span>Horario</h1><span class="spacer"></span><button class="btn ghost small" data-action="ics">⇩ Calendario</button></div>' +
      '<div class="card" style="margin-bottom:14px"><h2>hoy · ' + DAYS_LONG[today].toLowerCase() + '</h2><div class="list">' +
      (todays.length ? todays.map(classRow).join("") : '<div class="empty">Hoy no tienes clases 🎉</div>') + "</div></div>" +
      '<div class="week" style="margin-bottom:14px">' + order.map(function (d) {
        return '<div class="day ' + (d === today ? "today" : "") + '"><h3>' + DAYS[d] + "</h3>" + cs.filter(function (c) { return c.data.day === d; }).map(function (c) {
          return '<div class="cls" style="background:' + (c.data.color || COLORS[0]) + '" data-action="edit-class" data-id="' + c.id + '">' + esc(c.data.name) + "<small>" + c.data.start + "–" + c.data.end + "</small></div>";
        }).join("") + "</div>";
      }).join("") + "</div>" +
      '<div class="card"><h2>toda la semana</h2><div class="list">' + (cs.length ? order.map(function (d) {
        var dc = cs.filter(function (c) { return c.data.day === d; }); if (!dc.length) return "";
        return '<div class="small muted" style="margin-top:6px">' + DAYS_LONG[d] + "</div>" + dc.map(classRow).join("");
      }).join("") : '<div class="empty">Añade tus clases con ＋ y te aviso ' + S().remindClass + " min antes.</div>") + "</div></div>" +
      '<button class="fab" data-action="new-class" aria-label="Nueva clase">＋</button>';
  };
  function classRow(c) {
    return '<div class="item" style="border-left-color:' + (c.data.color || COLORS[0]) + '" data-action="edit-class" data-id="' + c.id + '"><div class="grow"><div class="t">' + esc(c.data.name) + '</div><div class="s">' +
      c.data.start + "–" + c.data.end + (c.data.room ? " · " + esc(c.data.room) : "") + (c.data.teacher ? " · " + esc(c.data.teacher) : "") + "</div></div></div>";
  }

  views.habitos = function () {
    var hb = habits(), days = []; for (var i = 6; i >= 0; i--) days.push(addDays(new Date(), -i));
    var maxP = 1, week = days.map(function (d) { var k = dkey(d), p = pomosOn(k); if (p > maxP) maxP = p; return { d: d, p: p, m: minutesOn(k) }; });
    var totalM = week.reduce(function (a, x) { return a + x.m; }, 0), done7 = tasks().filter(function (t) { return t.data.done && t.data.doneAt && t.data.doneAt.slice(0, 10) >= dkey(days[0]); }).length;
    var bySub = {}; sessions().forEach(function (s) { if (s.data.day >= dkey(days[0]) && s.data.mode === "focus") { var k = s.data.subject || "Sin materia"; bySub[k] = (bySub[k] || 0) + s.data.minutes; } });
    return '<div class="row"><h1><span class="path">~/estudio/habitos</span>Hábitos</h1><span class="spacer"></span><button class="btn ghost small" data-action="new-habit">＋ Hábito</button></div>' +
      '<div class="card" style="margin-bottom:14px"><div class="list">' + (hb.length ? hb.map(function (h) {
        var log = h.data.log || {};
        return '<div class="item habit"><div class="grow" data-action="edit-habit" data-id="' + h.id + '"><div class="t">' + esc(h.data.icon || "★") + " " + esc(h.data.name) + '</div><div class="s">Racha: ' + streak(h) + ' días 🔥</div></div><div class="habit-days">' +
          days.map(function (d) { var k = dkey(d); return '<button class="' + (log[k] ? "on" : "") + '" data-action="habit-day" data-id="' + h.id + '" data-k="' + k + '">' + DAYS[d.getDay()].charAt(0) + "</button>"; }).join("") + "</div></div>";
      }).join("") : '<div class="empty">Crea hábitos como "Repasar 20 min", "Leer", "Dormir 7 h"…</div>') + "</div></div>" +
      '<div class="grid g2"><div class="card"><h2>pomodoros --semana</h2><div class="bars">' + week.map(function (x) {
        return '<div class="b"><em>' + (x.p || "") + '</em><i style="height:' + Math.round(x.p / maxP * 100) + '%"></i><span>' + DAYS[x.d.getDay()] + "</span></div>";
      }).join("") + '</div></div><div class="card"><h2>resumen</h2><div class="stats-row" style="margin-bottom:12px">' +
      '<div class="stat"><b>' + Math.floor(totalM / 60) + "h " + (totalM % 60) + '</b><span>de foco</span></div><div class="stat"><b>' + done7 + '</b><span>tareas hechas</span></div><div class="stat"><b>' + studyStreak() + '🔥</b><span>racha</span></div></div>' +
      '<div class="list">' + Object.keys(bySub).sort(function (a, b) { return bySub[b] - bySub[a]; }).map(function (k) {
        return '<div class="row small"><span class="grow" style="flex:1">' + esc(k) + '</span><span class="muted">' + bySub[k] + " min</span></div>";
      }).join("") + "</div></div></div>";
  };

  views.ajustes = function () {
    var s = S(), ses = Sync.session;
    return '<h1><span class="path">~/estudio/ajustes</span>Ajustes</h1>' +
      '<div class="card" style="margin-bottom:14px"><h2>cuenta · sync</h2>' +
      (ses ? '<div class="row"><div class="grow" style="flex:1"><div>' + esc(ses.user.email) + '</div><div class="small muted">Tus datos se sincronizan entre Redmi, iPhone y PC.</div></div><button class="btn ghost small" data-action="sync-now">↻</button><button class="btn ghost small danger" data-action="logout">Salir</button></div>'
        : '<p class="small muted" style="margin-top:0">Inicia sesión con la misma cuenta en todos tus dispositivos para tener todo sincronizado.</p>' +
        '<label class="f">Correo</label><input id="authEmail" type="email" autocomplete="email" inputmode="email">' +
        '<label class="f">Contraseña (mín. 6)</label><input id="authPw" type="password" autocomplete="current-password">' +
        '<div class="row" style="margin-top:12px"><button class="btn primary" style="flex:1" data-action="login">Entrar</button><button class="btn ghost" style="flex:1" data-action="signup">Crear cuenta</button></div>') +
      "</div>" +
      '<div class="card" style="margin-bottom:14px"><h2>paisaje</h2><div class="grid g2"><div><label class="f">Escena</label><select data-set="scene">' +
      [["auto", "Automática (según la hora)"], ["amanecer", "Amanecer"], ["dia", "Día"], ["atardecer", "Atardecer"], ["noche", "Noche"]].map(function (o) { return '<option value="' + o[0] + '"' + (s.scene === o[0] ? " selected" : "") + ">" + o[1] + "</option>"; }).join("") +
      '</select></div><div><label class="f">Efectos</label><label class="row small" style="padding:12px 0"><input type="checkbox" data-set="petals"' + (s.petals ? " checked" : "") + '> Pétalos de sakura cayendo</label></div>' +
      '<div><label class="f">Modo reloj</label><select data-set="aodStyle"><option value="paisaje"' + (s.aodStyle !== "negro" ? " selected" : "") + '>Con paisaje (a color)</option><option value="negro"' + (s.aodStyle === "negro" ? " selected" : "") + '>Negro (ahorra batería)</option></select></div></div>' +
      '<div class="row wrap" style="margin-top:12px"><button class="btn ghost small" data-action="fullscreen">⛶ Pantalla completa</button><span class="small muted">Para bloquear el teléfono en esta app: Android → "Fijar app"; iPhone → "Acceso guiado".</span></div></div>' +
      '<div class="card" style="margin-bottom:14px"><h2>pomodoro</h2><div class="grid g2">' +
      num("focus", "Foco (min)", s.focus) + num("short", "Descanso corto", s.short) + num("long", "Descanso largo", s.long) + num("longEvery", "Largo cada N pomodoros", s.longEvery) + num("goal", "Meta diaria de pomodoros", s.goal) +
      '<div><label class="f">Tu nombre (para Bit)</label><input data-set="name" value="' + esc(s.name) + '"></div></div>' +
      '<div class="row" style="margin-top:12px"><label class="row small"><input type="checkbox" data-set="autoBreak"' + (s.autoBreak ? " checked" : "") + "> Iniciar descanso automático</label>" +
      '<label class="row small"><input type="checkbox" data-set="sound"' + (s.sound ? " checked" : "") + "> Sonido</label></div></div>" +
      '<div class="card" style="margin-bottom:14px"><h2>recordatorios</h2><div class="grid g2">' + num("remindClass", "Aviso antes de clase (min)", s.remindClass) + num("remindTask", "Aviso antes de entrega (min)", s.remindTask) + "</div>" +
      '<p class="small muted">Los avisos salen mientras la app está abierta (o en modo reloj). Para avisos aunque la app esté cerrada, usa "Añadir a Google Calendar" en cada tarea y "⇩ Calendario" en Horario.</p>' +
      '<button class="btn ghost small" data-action="notif">Permitir notificaciones</button></div>' +
      '<div class="card"><h2>datos</h2><div class="row wrap"><button class="btn ghost small" data-action="export">Exportar copia</button><label class="btn ghost small">Importar<input type="file" accept=".json" data-action="import" class="hidden"></label></div>' +
      '<p class="small muted">Estudio v1 · hecho a tu medida.</p></div>';
  };
  function num(k, l, v) { return '<div><label class="f">' + l + '</label><input type="number" min="1" max="180" inputmode="numeric" data-set="' + k + '" value="' + v + '"></div>'; }

  // ===================== formularios (modal) =====================
  function openModal(html) { $("#modalCard").innerHTML = html; $("#modal").classList.remove("hidden"); var f = $("#modalCard input"); if (f && window.innerWidth > 700) f.focus(); }
  function closeModal() { $("#modal").classList.add("hidden"); $("#modalCard").innerHTML = ""; }

  function taskForm(t) {
    var d = t ? t.data : { title: "", subject: "", due: dkey(), time: "", prio: 2, notes: "" };
    var subs = {}; tasks().forEach(function (x) { if (x.data.subject) subs[x.data.subject] = 1; }); classes().forEach(function (c) { subs[c.data.name] = 1; });
    openModal('<h2>' + (t ? "editar tarea" : "nueva tarea") + "</h2>" +
      '<label class="f">Qué hay que hacer</label><input id="fTitle" value="' + esc(d.title) + '" placeholder="Ej: Taller de cálculo">' +
      '<label class="f">Materia</label><input id="fSub" list="subList" value="' + esc(d.subject) + '"><datalist id="subList">' + Object.keys(subs).map(function (s) { return '<option value="' + esc(s) + '">'; }).join("") + "</datalist>" +
      '<div class="grid g2"><div><label class="f">Fecha de entrega</label><input id="fDue" type="date" value="' + esc(d.due || "") + '"></div><div><label class="f">Hora</label><input id="fTime" type="time" value="' + esc(d.time || "") + '"></div></div>' +
      '<label class="f">Prioridad</label><div class="seg" id="fPrio">' + [[1, "Baja"], [2, "Media"], [3, "Alta"]].map(function (p) { return '<button type="button" class="' + ((d.prio || 2) === p[0] ? "on" : "") + '" data-action="prio" data-p="' + p[0] + '">' + p[1] + "</button>"; }).join("") + "</div>" +
      '<label class="f">Notas</label><textarea id="fNotes" rows="3">' + esc(d.notes || "") + "</textarea>" +
      '<div class="row wrap" style="margin-top:16px">' + (t ? '<button class="btn ghost danger" data-action="del-task" data-id="' + t.id + '">Borrar</button>' : "") +
      (t && d.due ? '<a class="btn ghost" target="_blank" rel="noopener" href="' + gcalLink(t) + '">+ Google Calendar</a>' : "") +
      '<span class="spacer"></span><button class="btn ghost" data-action="close">Cancelar</button><button class="btn primary" data-action="save-task" data-id="' + (t ? t.id : "") + '">Guardar</button></div>');
  }
  function classForm(c) {
    var d = c ? c.data : { name: "", day: new Date().getDay() || 1, start: "08:00", end: "10:00", room: "", teacher: "", color: COLORS[classes().length % COLORS.length] };
    openModal('<h2>' + (c ? "editar clase" : "nueva clase") + "</h2>" +
      '<label class="f">Materia</label><input id="cName" value="' + esc(d.name) + '" placeholder="Ej: Álgebra lineal">' +
      '<label class="f">Día</label><select id="cDay">' + [1, 2, 3, 4, 5, 6, 0].map(function (i) { return '<option value="' + i + '"' + (d.day === i ? " selected" : "") + ">" + DAYS_LONG[i] + "</option>"; }).join("") + "</select>" +
      '<div class="grid g2"><div><label class="f">Inicio</label><input id="cStart" type="time" value="' + d.start + '"></div><div><label class="f">Fin</label><input id="cEnd" type="time" value="' + d.end + '"></div></div>' +
      '<div class="grid g2"><div><label class="f">Salón / enlace</label><input id="cRoom" value="' + esc(d.room || "") + '"></div><div><label class="f">Profesor</label><input id="cTeacher" value="' + esc(d.teacher || "") + '"></div></div>' +
      '<label class="f">Color</label><div class="swatches" id="cColor" data-color="' + d.color + '">' + COLORS.map(function (col) { return '<button type="button" class="' + (col === d.color ? "on" : "") + '" style="background:' + col + '" data-action="color" data-c="' + col + '"></button>'; }).join("") + "</div>" +
      '<div class="row" style="margin-top:16px">' + (c ? '<button class="btn ghost danger" data-action="del-class" data-id="' + c.id + '">Borrar</button>' : "") +
      '<span class="spacer"></span><button class="btn ghost" data-action="close">Cancelar</button><button class="btn primary" data-action="save-class" data-id="' + (c ? c.id : "") + '">Guardar</button></div>');
  }
  function habitForm(h) {
    var d = h ? h.data : { name: "", icon: "📖" };
    openModal('<h2>' + (h ? "editar hábito" : "nuevo hábito") + "</h2>" +
      '<label class="f">Hábito</label><input id="hName" value="' + esc(d.name) + '" placeholder="Ej: Repasar apuntes 20 min">' +
      '<label class="f">Ícono</label><div class="swatches" id="hIcon" data-icon="' + esc(d.icon) + '">' + ["📖", "🧠", "💧", "🏃", "😴", "🧘", "✍️", "🇵🇭", "🎸", "🍎"].map(function (i) {
        return '<button type="button" class="' + (i === d.icon ? "on" : "") + '" style="background:var(--panel2);font-size:16px" data-action="icon" data-i="' + i + '">' + i + "</button>";
      }).join("") + "</div>" +
      '<div class="row" style="margin-top:16px">' + (h ? '<button class="btn ghost danger" data-action="del-habit" data-id="' + h.id + '">Borrar</button>' : "") +
      '<span class="spacer"></span><button class="btn ghost" data-action="close">Cancelar</button><button class="btn primary" data-action="save-habit" data-id="' + (h ? h.id : "") + '">Guardar</button></div>');
  }

  // ===================== modo reloj (siempre encendido) =====================
  var wakeLock = null, aodOn = false, aodMove = 0;
  function aodEnter() {
    aodOn = true; $("#aod").classList.remove("hidden"); $("#aodBot").innerHTML = botSVG(currentBotState());
    if (!$("#aodFuji").innerHTML) $("#aodFuji").innerHTML = Scene.fujiOutline();
    var scenic = S().aodStyle !== "negro";
    $("#aod").classList.toggle("scenic", scenic);
    if (scenic) {
      var pet = ""; for (var i = 0; i < 7; i++) pet += '<i class="petal" style="left:' + (Math.random() * 100).toFixed(0) + '%;width:10px;height:7px;animation-duration:' + (14 + Math.random() * 10).toFixed(1) + 's,' + (3 + Math.random() * 3).toFixed(1) + 's;animation-delay:-' + (Math.random() * 20).toFixed(1) + 's,0s"></i>';
      $("#aodScene").innerHTML = '<div class="aod-art">' + Scene.art(S().scene) + '</div><div class="aod-branch">' + Scene.branch() + "</div>" + pet + '<div class="aod-shade"></div>';
    } else $("#aodScene").innerHTML = "";
    var el = document.documentElement;
    try { if (el.requestFullscreen) el.requestFullscreen().catch(function () { }); } catch (e) { }
    requestWake(); aodTick(); aodShift();
  }
  function aodExit() {
    aodOn = false; $("#aod").classList.add("hidden");
    try { if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen(); } catch (e) { }
    if (wakeLock) { wakeLock.release().catch(function () { }); wakeLock = null; }
  }
  function musicUI() {
    var b = $("#tbMusic"); if (b) { b.classList.toggle("on", Lofi.playing); b.textContent = Lofi.playing ? "♪ lofi" : "♪"; }
    var p = $("#btnLofi"); if (p) { p.className = "btn " + (Lofi.playing ? "violet" : "primary"); p.textContent = Lofi.playing ? "❚❚ Pausar lofi" : "▶ Lofi de Bit"; }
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
      if (d.fullscreenElement || d.webkitFullscreenElement) { (d.exitFullscreen || d.webkitExitFullscreen).call(d); }
      else if (el.requestFullscreen) el.requestFullscreen({ navigationUI: "hide" }).catch(function () { toast("Instálala como app para verla a pantalla completa"); });
      else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
      else toast("En iPhone: instálala con Compartir → Agregar a inicio");
    } catch (e) { toast("Pantalla completa no disponible aquí"); }
  }
  function requestWake() {
    if ("wakeLock" in navigator) navigator.wakeLock.request("screen").then(function (w) { wakeLock = w; }).catch(function () { });
  }
  function aodShift() { // mueve el reloj cada minuto para no marcar la pantalla
    var x = 50 + (Math.random() * 12 - 6), y = 50 + (Math.random() * 12 - 6), i = $("#aodInner");
    i.style.left = x + "%"; i.style.top = y + "%";
    var h = new Date().getHours(); $("#aod").classList.toggle("dim", h >= 22 || h < 6);
  }
  function aodTick() {
    var now = new Date();
    $("#aodTime").textContent = hm(now); $("#aodDate").textContent = longDate(now);
    var hh = now.getHours(); $("#aodKicker").textContent = (hh >= 5 && hh < 12 ? "Mañana" : hh < 18 ? "Tarde" : "Noche") + " · Estudio" + (window.Lofi && Lofi.playing ? "  ·  ♪ lofi" : "");
    var st = Timer.st;
    $("#aodTimer").textContent = st.running || st.left ? (st.mode === "focus" ? "◷ Foco " : "☕ Descanso ") + mmss(Timer.remaining()) + (st.running ? "" : " (pausa)") : "";
    var nc = nextClass(), t = tasksOpen()[0], parts = [];
    if (nc && nc.inMin < 1440) parts.push(nc.now ? "Ahora: " + nc.c.data.name : nc.c.data.name + " en " + (nc.inMin >= 60 ? Math.floor(nc.inMin / 60) + " h " : "") + nc.inMin % 60 + " min");
    if (t) parts.push("Entrega: " + t.data.title + (t.data.due ? " · " + relDay(t.data.due) : ""));
    $("#aodNext").textContent = parts.join("   •   ");
  }

  // ===================== render y eventos =====================
  function render() {
    var r = (location.hash || "#inicio").slice(1); if (!views[r]) r = "inicio";
    var changed = r !== route; route = r;
    var v = $("#view"), y = window.scrollY;
    v.innerHTML = views[r]();
    if (changed) { v.style.animation = "none"; v.offsetHeight; v.style.animation = ""; window.scrollTo(0, 0); } else window.scrollTo(0, y);
    Array.prototype.forEach.call(document.querySelectorAll(".rail a"), function (a) { a.classList.toggle("active", a.getAttribute("data-route") === r); });
    clock();
  }
  function clock() {
    var now = new Date(); $("#tbClock").textContent = hm(now);
    var st = Timer.st, mini = $("#tbMini");
    mini.textContent = st.running ? (st.mode === "focus" ? "◷ " : "☕ ") + mmss(Timer.remaining()) : "";
    var ht = $("#homeTime"); if (ht) ht.textContent = hm(now);
    if (route === "foco") {
      var rt = $("#ringTime"), rp = $("#ringProg");
      if (rt) rt.textContent = mmss(Timer.remaining());
      if (rp) { var C = 2 * Math.PI * 140; rp.setAttribute("stroke-dashoffset", C * (1 - Math.max(0, Math.min(1, Timer.remaining() / Timer.dur(st.mode))))); }
    }
    if (aodOn) aodTick();
  }

  document.addEventListener("click", function (e) {
    unlockAudio();
    var el = e.target.closest("[data-action]"); if (!el) return;
    var a = el.getAttribute("data-action"), id = el.getAttribute("data-id");
    if (a === "aod-exit") { aodExit(); return; }
    if (el.tagName === "SELECT" || (el.tagName === "INPUT" && el.type === "file")) return;
    if (el.tagName === "A" && !el.getAttribute("href")) e.preventDefault();
    switch (a) {
      case "aod": aodEnter(); break;
      case "fullscreen": toggleFullscreen(); break;
      case "lofi": Lofi.toggle(); musicUI(); break;
      case "rain": Lofi.setRain(!Lofi.rain); musicUI(); break;
      case "radio": toggleRadio(); break;
      case "start": Timer.start(); break;
      case "pause": Timer.pause(); break;
      case "reset": Timer.reset(); break;
      case "skip": Timer.skip(); break;
      case "mode": Timer.setMode(el.getAttribute("data-m")); break;
      case "filter": taskFilter = el.getAttribute("data-f"); render(); break;
      case "new-task": taskForm(null); break;
      case "edit-task": taskForm(Store.get(id)); break;
      case "toggle-task": var t = Store.get(id); var dn = !t.data.done; Store.patch(id, { done: dn, doneAt: dn ? new Date().toISOString() : "" }); if (dn) { celebrate(); chime("break"); } render(); break;
      case "focus-task": Timer.st.taskId = id; Timer.setMode("focus"); location.hash = "#foco"; break;
      case "prio": Array.prototype.forEach.call(el.parentNode.children, function (b) { b.classList.toggle("on", b === el); }); break;
      case "save-task":
        var title = $("#fTitle").value.trim(); if (!title) { toast("Escribe qué hay que hacer"); return; }
        var pb = $("#fPrio .on"), old = id ? Store.get(id) : null;
        Store.put("task", Object.assign({}, old ? old.data : { done: false }, { title: title, subject: $("#fSub").value.trim(), due: $("#fDue").value, time: $("#fTime").value, prio: pb ? +pb.getAttribute("data-p") : 2, notes: $("#fNotes").value }), id || null);
        closeModal(); render(); toast("Tarea guardada"); break;
      case "del-task": if (confirm("¿Borrar esta tarea?")) { Store.remove(id); closeModal(); render(); } break;
      case "new-class": classForm(null); break;
      case "edit-class": classForm(Store.get(id)); break;
      case "color": $("#cColor").setAttribute("data-color", el.getAttribute("data-c")); Array.prototype.forEach.call(el.parentNode.children, function (b) { b.classList.toggle("on", b === el); }); break;
      case "save-class":
        var nm = $("#cName").value.trim(); if (!nm) { toast("Escribe la materia"); return; }
        if (toMin($("#cEnd").value) <= toMin($("#cStart").value)) { toast("La hora de fin debe ser después del inicio"); return; }
        Store.put("class", { name: nm, day: +$("#cDay").value, start: $("#cStart").value, end: $("#cEnd").value, room: $("#cRoom").value.trim(), teacher: $("#cTeacher").value.trim(), color: $("#cColor").getAttribute("data-color") }, id || null);
        closeModal(); render(); toast("Clase guardada"); break;
      case "del-class": if (confirm("¿Borrar esta clase?")) { Store.remove(id); closeModal(); render(); } break;
      case "ics": if (!classes().length) toast("Primero añade clases"); else exportICS(); break;
      case "new-habit": habitForm(null); break;
      case "edit-habit": habitForm(Store.get(id)); break;
      case "icon": $("#hIcon").setAttribute("data-icon", el.getAttribute("data-i")); Array.prototype.forEach.call(el.parentNode.children, function (b) { b.classList.toggle("on", b === el); }); break;
      case "save-habit":
        var hn = $("#hName").value.trim(); if (!hn) { toast("Escribe el hábito"); return; }
        var oh = id ? Store.get(id) : null;
        Store.put("habit", Object.assign({ log: {}, order: habits().length }, oh ? oh.data : {}, { name: hn, icon: $("#hIcon").getAttribute("data-icon") }), id || null);
        closeModal(); render(); break;
      case "del-habit": if (confirm("¿Borrar este hábito?")) { Store.remove(id); closeModal(); render(); } break;
      case "habit-day":
        var h = Store.get(id), log = Object.assign({}, h.data.log), k = el.getAttribute("data-k");
        if (log[k]) delete log[k]; else { log[k] = true; celebrate(); }
        Store.patch(id, { log: log }); render(); break;
      case "close": closeModal(); break;
      case "login": case "signup":
        var em = $("#authEmail").value.trim(), pw = $("#authPw").value;
        if (!em || pw.length < 6) { toast("Correo y contraseña de al menos 6 caracteres"); return; }
        el.disabled = true;
        (a === "login" ? Sync.signIn(em, pw).then(function () { toast("¡Sesión iniciada! Sincronizando…"); render(); })
          : Sync.signUp(em, pw).then(function (r) {
            if (r === "in") { toast("Cuenta creada ✔"); Sync.run(); render(); }
            else openModal("<h2>Revisa tu correo</h2><p>Te enviamos un enlace de confirmación a <b>" + esc(em) + "</b>. Ábrelo (aunque la página que abre no cargue, la cuenta queda confirmada) y luego vuelve aquí y toca <b>Entrar</b>.</p><button class='btn primary block' data-action='close'>Entendido</button>");
          })).catch(function (err) { toast(/invalid login/i.test(err.message) ? "Correo o contraseña incorrectos" : /not confirmed/i.test(err.message) ? "Confirma tu correo primero (revisa tu bandeja)" : err.message, 4500); el.disabled = false; });
        break;
      case "logout": if (confirm("¿Cerrar sesión en este dispositivo? Tus datos quedan guardados en la nube.")) { Sync.signOut(); render(); } break;
      case "sync-now": Sync.run().then(function () { toast("Sincronizado"); }); break;
      case "notif": if ("Notification" in window) Notification.requestPermission().then(function (p) { toast(p === "granted" ? "Notificaciones activadas" : "No se permitieron notificaciones"); }); else toast("Este navegador no permite notificaciones web"); break;
      case "export": download("estudio-copia-" + dkey() + ".json", JSON.stringify(Store.items), "application/json"); break;
    }
  });
  document.addEventListener("change", function (e) {
    var el = e.target;
    if (el.getAttribute("data-action") === "pick-task") { Timer.st.taskId = el.value; Timer.save(); render(); return; }
    if (el.getAttribute("data-action") === "import" && el.files[0]) {
      var rd = new FileReader();
      rd.onload = function () {
        try { var data = JSON.parse(rd.result), n = 0; Object.keys(data).forEach(function (k) { var x = data[k]; if (x && x.id && x.kind) { var cur = Store.items[x.id]; if (cur && cur.kind === "task" && cur.data.done) x.data.done = true, x.data.doneAt = cur.data.doneAt; Store.items[x.id] = x; Store.dirty[x.id] = 1; n++; } }); Store.save(); Sync.soon(); render(); toast(n + " elementos importados"); }
        catch (err) { toast("Archivo no válido"); }
      };
      rd.readAsText(el.files[0]); return;
    }
    var k = el.getAttribute("data-set"); if (!k) return;
    var v = el.type === "checkbox" ? el.checked : el.type === "number" ? Math.max(1, Math.min(180, parseInt(el.value, 10) || DEFAULTS[k])) : el.value.trim();
    var ch = {}; ch[k] = v; setS(ch);
    if (!Timer.st.running && ["focus", "short", "long"].indexOf(k) >= 0) { Timer.st.left = 0; Timer.save(); }
    if (k === "scene" || k === "petals") applyScene();
    toast("Guardado", 1200);
  });
  $("#modal").addEventListener("click", function (e) { if (e.target.id === "modal") closeModal(); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { if (aodOn) aodExit(); else closeModal(); }
    if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA" || e.target.tagName === "SELECT") return;
    if (e.key === " " && route === "foco") { e.preventDefault(); Timer.st.running ? Timer.pause() : Timer.start(); }
    if (e.key === "r" || e.key === "R") aodOn ? aodExit() : aodEnter();
    if (e.key === "m" || e.key === "M") { Lofi.toggle(); musicUI(); }
  });
  document.addEventListener("input", function (e) { if (e.target.getAttribute("data-action") === "vol") Lofi.setVolume(+e.target.value); });
  window.addEventListener("hashchange", render);
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) { Timer.tick(); Sync.run(); if (aodOn) requestWake(); render(); }
  });
  window.addEventListener("online", function () { Sync.run(); });

  // bucles
  var lastMin = -1;
  setInterval(function () {
    Timer.tick(); clock();
    var m = new Date().getMinutes();
    if (m !== lastMin) { lastMin = m; checkReminders(); refreshBots(); applyScene(); if (aodOn) aodShift(); }
  }, 500);
  setInterval(function () { Sync.run(); }, 60000);

  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    navigator.serviceWorker.register("sw.js").catch(function (e) { console.warn("sw", e); });
  }

  function applyScene() { var s = S(); Scene.apply(s.scene, s.petals); }
  applyScene();
  render();
  Sync.setDot(Sync.session ? "" : "");
  Sync.run();
  if (!Sync.session && !LS.getItem("es.welcomed")) {
    LS.setItem("es.welcomed", "1");
    openModal('<div class="hero" style="margin-bottom:10px">' + botSVG("happy") + '<div class="bubble">¡Hola! Soy <b>Bit</b>, tu compañero de estudio.</div></div>' +
      '<p>Aquí tienes pomodoro, tareas con fechas de entrega, tu horario, hábitos y un <b>modo reloj</b> para dejar el teléfono en el escritorio.</p>' +
      '<p class="small muted">Para sincronizar entre tus dispositivos, crea tu cuenta en Ajustes.</p>' +
      '<div class="row"><a class="btn ghost" href="#ajustes" data-action="close" style="flex:1;text-align:center;text-decoration:none">Crear cuenta</a><button class="btn primary" style="flex:1" data-action="close">¡Vamos!</button></div>');
  }
})();
