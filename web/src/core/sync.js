/* Supabase account and sync layer: auth (email, recovery, OAuth PKCE) and the
   push/pull of local items. Exports Sync.
   The app fills Sync.hooks to react: onSignedOut() and onDataChanged(). */
import { ESTUDIO_CONFIG as CFG } from "./config.js";
import { I18N, T } from "./i18n.js";
import { Store } from "./store.js";

var LS = window.localStorage;

var $ = function (s, r) { return (r || document).querySelector(s); };
var HOME_URL = location.origin + location.pathname;

function b64url(bytes) {
  var s = ""; for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

// The server keeps at most 1 MB per item (#243); JSON text this long can't fit, so it is never sent.
var MAX_ITEM_CHARS = 1000000;
/** The message in a PostgREST error body, or the body itself. */
function serverMessage(t) { try { var j = JSON.parse(t); return String(j.message || j.error || t); } catch (e) { return String(t || ""); } }

var Sync = {
  session: JSON.parse(LS.getItem("es.session") || "null"),
  lastPull: LS.getItem("es.lastPull") || "1970-01-01T00:00:00Z",
  busy: false, timer: null,
  hooks: { onSignedOut: function () { }, onDataChanged: function () { }, notice: function () { } },
  setDot: function (st) { var d = $("#syncDot"); if (d) d.className = "sync-dot " + (st || ""); },
  headers: function (auth) { var h = { apikey: CFG.supabaseKey, "Content-Type": "application/json" }; if (auth && this.session) h.Authorization = "Bearer " + this.session.access_token; return h; },
  auth: function (path, body, method) {
    return fetch(CFG.supabaseUrl + "/auth/v1/" + path, { method: method || "POST", headers: this.headers(method === "PUT"), body: JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.msg || j.error_description || j.message || "Error " + r.status); return j; }); });
  },
  // The local store belongs to one account. A different account never sees, or uploads,
  // the previous one's items: its synced cache is dropped, and unsynced edits block the switch.
  // Owner = user + sign-in method: email, Google and GitHub are separate accounts (#187).
  claim: function (uid) {
    var owner = LS.getItem("es.owner");
    if (owner && owner !== uid) {
      if (Object.keys(Store.dirty).length) { var e = new Error(T("err_pending_owner")); e.code = "pending_owner"; throw e; }
      Store.clear();
    }
    LS.setItem("es.owner", uid);
  },
  // method: how this session started (email, google, github); a refresh keeps it.
  keep: function (j, method) {
    var meta = (j.user && j.user.user_metadata) || {}, app = (j.user && j.user.app_metadata) || {};
    var prev = this.session && this.session.user.id === j.user.id ? this.session : null;
    method = method || (prev && prev.method) || app.provider || "email";
    if (["email", "google", "github"].indexOf(method) < 0) method = "email";
    this.claim(j.user.id + ":" + method);
    var linked = Array.isArray(app.providers) && app.providers.length ? app.providers : (prev && prev.user.providers) || [method];
    this.session = { access_token: j.access_token, refresh_token: j.refresh_token, expires_at: Date.now() + (j.expires_in || 3600) * 1000, method: method, user: { id: j.user.id, email: j.user.email, name: meta.name || "", metadata: meta, providers: linked } };
    LS.setItem("es.session", JSON.stringify(this.session));
    Live.token();
  },
  signUp: function (email, pw, name) {
    var self = this;
    return this.auth("signup?redirect_to=" + encodeURIComponent(HOME_URL), { email: email, password: pw, data: { name: name || "", lang: I18N.lang } })
      .then(function (j) {
        // Supabase answers a sign-up for an address it already knows (here: a Google or
        // GitHub account with this email) with a user that has no identities.
        if (j.user && Array.isArray(j.user.identities) && !j.user.identities.length || j.identities && !j.identities.length) {
          var e = new Error(T("email_taken")); e.code = "email_taken"; throw e;
        }
        if (j.access_token) { self.keep(j, "email"); return "in"; } return "confirm";
      });
  },
  signIn: function (email, pw) { var self = this; return this.auth("token?grant_type=password", { email: email, password: pw }).then(function (j) { self.keep(j, "email"); self.setLang(I18N.lang); self.lastPull = "1970-01-01T00:00:00Z"; return self.run(); }); },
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
      .then(function (u) { self.keep({ access_token: p.access_token, refresh_token: p.refresh_token, expires_in: +p.expires_in || 3600, user: u }, "email"); self.lastPull = "1970-01-01T00:00:00Z"; });
  },
  // Which OAuth providers the Supabase project has enabled (public settings, anon key only).
  providers: null, providersReq: null,
  loadProviders: function () {
    var self = this;
    if (this.providersReq) return this.providersReq;
    this.providersReq = fetch(CFG.supabaseUrl + "/auth/v1/settings", { headers: { apikey: CFG.supabaseKey } })
      .then(function (r) { return r.ok ? r.json() : {}; })
      .then(function (j) { self.providers = j.external || {}; return self.providers; })
      .catch(function () { self.providers = {}; return self.providers; });
    return this.providersReq;
  },
  // PKCE: the verifier never leaves the browser; only its SHA-256 challenge goes in the URL.
  oauthStart: function (provider) {
    var url = CFG.supabaseUrl + "/auth/v1/authorize?provider=" + encodeURIComponent(provider) + "&redirect_to=" + encodeURIComponent(HOME_URL);
    if (!(window.crypto && crypto.subtle && crypto.getRandomValues && window.TextEncoder)) { location.href = url; return Promise.resolve(); }
    var b = new Uint8Array(32); crypto.getRandomValues(b);
    var verifier = b64url(b);
    try { sessionStorage.setItem("es.oauth", JSON.stringify({ provider: provider, verifier: verifier })); } catch (e) { }
    return crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier)).then(function (buf) {
      location.href = url + "&code_challenge=" + b64url(new Uint8Array(buf)) + "&code_challenge_method=s256";
    });
  },
  oauthCallback: function () {
    var self = this, q = new URLSearchParams(location.search);
    var code = q.get("code"), errCode = q.get("error") || "", errDesc = q.get("error_description") || "";
    if (!code && !errCode && !errDesc) return Promise.resolve(null);
    history.replaceState(null, "", location.pathname);
    var saved = {};
    try { saved = JSON.parse(sessionStorage.getItem("es.oauth") || "{}"); sessionStorage.removeItem("es.oauth"); } catch (e) { }
    if (errCode || errDesc) {
      setTimeout(function () { self.hooks.notice(/access_denied|cancel/i.test(errCode + " " + errDesc) ? T("auth_cancelled") : T("auth_err"), 4500); }, 300);
      return Promise.resolve("error");
    }
    if (!saved.verifier) {
      setTimeout(function () { self.hooks.notice(T("auth_err"), 4500); }, 300);
      return Promise.resolve("error");
    }
    return this.auth("token?grant_type=pkce", { auth_code: code, code_verifier: saved.verifier })
      .then(function (j) { self.keep(j, saved.provider); self.setLang(I18N.lang); self.lastPull = "1970-01-01T00:00:00Z"; return self.run(); })
      .then(function () { return "login"; })
      .catch(function (e) { setTimeout(function () { self.hooks.notice(e && e.code === "pending_owner" ? e.message : T("auth_err"), 5000); }, 300); return "error"; });
  },
  // Deletes the account and all its synced data on the server (#26). Needs a fresh token.
  deleteAccount: function () {
    var self = this;
    Push.forget();
    return this.refresh().then(function () {
      return fetch(CFG.supabaseUrl + "/functions/v1/delete-account", { method: "POST", headers: self.headers(true), body: JSON.stringify({ confirm: "DELETE", space: self.space() }) });
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || !j.deleted) throw new Error(j.error || "Error " + r.status); });
    }).then(function () {
      // The server already revoked every session; only local state is left to clear.
      Live.stop();
      self.session = null; LS.removeItem("es.session"); LS.removeItem("es.owner"); self.lastPull = "1970-01-01T00:00:00Z"; self.setDot("");
      Store.clear();
      Object.keys(LS).forEach(function (k) { if (k.indexOf("es.reconciled.") === 0) LS.removeItem(k); });
    });
  },
  signOut: function () {
    Live.stop();
    Push.forget();
    if (this.session) fetch(CFG.supabaseUrl + "/auth/v1/logout", { method: "POST", headers: this.headers(true) }).catch(function () { });
    this.session = null; LS.removeItem("es.session"); this.lastPull = "1970-01-01T00:00:00Z"; this.setDot("");
  },
  refresh: function () {
    var self = this;
    if (!this.session) return Promise.reject(new Error("no session"));
    if (this.session.expires_at - Date.now() > 60000) return Promise.resolve();
    return this.auth("token?grant_type=refresh_token", { refresh_token: this.session.refresh_token }).then(function (j) { self.keep(j); })
      .catch(function (e) {
        if (/invalid|not found|revoked/i.test(e.message)) {
          // Nothing pending: forget the account's data here. Pending edits stay for the same account.
          if (!Object.keys(Store.dirty).length) { Store.clear(); LS.removeItem("es.owner"); }
          self.signOut(); self.hooks.onSignedOut();
        }
        throw e;
      });
  },
  // Once per account and device: queue local items the server does not have.
  // Items marked clean against an older backend would otherwise never upload.
  space: function () { return (this.session && this.session.method) || "email"; },
  // Profile (#17): the username is unique across users, so it lives in public.profiles;
  // the photo is private in Storage at avatars/<user id>/<space>.webp.
  setUsername: function (name) {
    var self = this;
    return this.refresh().then(function () {
      var h = self.headers(true); h.Prefer = "resolution=merge-duplicates,return=minimal";
      return fetch(CFG.supabaseUrl + "/rest/v1/profiles?on_conflict=user_id,space", { method: "POST", headers: h,
        body: JSON.stringify({ user_id: self.session.user.id, space: self.space(), username: name }) });
    }).then(function (r) {
      if (r.ok) return;
      return r.json().catch(function () { return {}; }).then(function (j) {
        var e = new Error(j.message || "Error " + r.status);
        e.code = j.code === "23505" || r.status === 409 ? "taken" : j.code === "23514" ? "invalid" : "error";
        throw e;
      });
    });
  },
  avatarPath: function () { return this.session.user.id + "/" + this.space() + ".webp"; },
  uploadAvatar: function (blob) {
    var self = this;
    return this.refresh().then(function () {
      var h = self.headers(true); h["Content-Type"] = blob.type; h["x-upsert"] = "true"; h["Cache-Control"] = "no-cache";
      return fetch(CFG.supabaseUrl + "/storage/v1/object/avatars/" + self.avatarPath(), { method: "POST", headers: h, body: blob });
    }).then(function (r) { if (!r.ok) throw new Error("Error " + r.status); return self.avatarPath(); });
  },
  removeAvatar: function () {
    var self = this;
    return this.refresh().then(function () {
      return fetch(CFG.supabaseUrl + "/storage/v1/object/avatars/" + self.avatarPath(), { method: "DELETE", headers: self.headers(true) });
    }).then(function (r) { if (!r.ok && r.status !== 404) throw new Error("Error " + r.status); });
  },
  avatarData: function (path) {
    var self = this;
    return this.refresh().then(function () {
      return fetch(CFG.supabaseUrl + "/storage/v1/object/authenticated/avatars/" + path, { headers: self.headers(true) });
    }).then(function (r) { if (!r.ok) throw new Error("Error " + r.status); return r.blob(); })
      .then(function (b) { return new Promise(function (ok, no) { var f = new FileReader(); f.onload = function () { ok(f.result); }; f.onerror = no; f.readAsDataURL(b); }); });
  },
  reconcile: function (uidv) {
    var key = "es.reconciled." + uidv + ":" + this.space();
    if (LS.getItem(key)) return Promise.resolve();
    return fetch(CFG.supabaseUrl + "/rest/v1/items?select=id&space=eq." + this.space() + "&limit=100000", { headers: this.headers(true) })
      .then(function (r) { if (!r.ok) return r.text().then(function (t) { throw new Error(t); }); return r.json(); })
      .then(function (rows) {
        var have = {}; rows.forEach(function (r) { have[r.id] = 1; });
        Object.keys(Store.items).forEach(function (id) { if (!have[id]) Store.dirty[id] = 1; });
        Store.save(); LS.setItem(key, "1");
      });
  },
  soon: function (ms) { var self = this; clearTimeout(this.timer); this.timer = setTimeout(function () { self.run(); }, ms || 1500); },
  // Uploads the pending changes and resolves to the first rejection's reason, or "". A batch the server
  // rejects is sent again one item at a time, so one item it can't take no longer holds back the rest;
  // rejected items stay pending, with their reason in this.rejected (#243). An item is marked clean only
  // if it hasn't changed since it was sent. Network failures still reject, ending the run.
  upload: function (uidv) {
    var self = this, space = this.space(), rejected = {}, send = [];
    Object.keys(Store.dirty).forEach(function (id) {
      var x = Store.items[id];
      // A pending id with no item left can't be uploaded; dropping it keeps it from blocking every push.
      if (!x) { delete Store.dirty[id]; return; }
      if (JSON.stringify(x.data || {}).length > MAX_ITEM_CHARS) { rejected[id] = "too_big"; return; }
      send.push({ id: id, user_id: uidv, space: space, kind: x.kind, data: x.data, deleted: !!x.deleted, updated_at: x.updated_at });
    });
    var h = this.headers(true); h.Prefer = "resolution=merge-duplicates,return=minimal";
    function post(rows) {
      return fetch(CFG.supabaseUrl + "/rest/v1/items?on_conflict=user_id,space,id", { method: "POST", headers: h, body: JSON.stringify(rows) })
        .then(function (r) {
          if (r.ok) { rows.forEach(function (row) { var x = Store.items[row.id]; if (x && x.updated_at === row.updated_at) delete Store.dirty[row.id]; }); return null; }
          return r.text().then(function (t) { return serverMessage(t) || "Error " + r.status; });
        });
    }
    var done = !send.length ? Promise.resolve() : post(send).then(function (err) {
      if (err == null) return;
      if (send.length === 1) { rejected[send[0].id] = err; return; }
      return send.reduce(function (p, row) {
        return p.then(function () { return post([row]).then(function (e) { if (e != null) rejected[row.id] = e; }); });
      }, Promise.resolve());
    });
    return done.then(function () {
      Store.save(); self.rejected = rejected;
      var first = Object.keys(rejected)[0];
      return first ? rejected[first] : "";
    });
  },
  // A call made while a sync is running waits for it and then runs once more (calls made meanwhile share
  // that one rerun), so the caller sees what the server has after its own changes, not before (#238).
  run: function () {
    var self = this;
    if (this.busy) {
      if (!this.next) this.next = this.current.then(function () { self.next = null; return self.run(); });
      return this.next;
    }
    if (!this.session || !CFG.supabaseUrl) return Promise.resolve();
    if (!navigator.onLine) { this.lastError = "offline"; return Promise.resolve(); }
    this.busy = true; this.setDot("busy");
    var uidv = this.session.user.id;
    var pushErr = "";
    return (this.current = this.refresh().then(function () { return self.reconcile(uidv); }).then(function () {
      return self.upload(uidv).then(function (err) { pushErr = err; });
    }).then(function () {
      // The download runs even when an upload was rejected, so other devices' changes still arrive (#243).
      var since = new Date(new Date(self.lastPull).getTime() - 600000).toISOString();
      return fetch(CFG.supabaseUrl + "/rest/v1/items?select=*&space=eq." + self.space() + "&updated_at=gt." + encodeURIComponent(since) + "&order=updated_at.asc&limit=5000", { headers: self.headers(true) })
        .then(function (r) { if (!r.ok) return r.text().then(function (t) { throw new Error(t); }); return r.json(); });
    }).then(function (rows) {
      var changed = false, max = self.lastPull;
      rows.forEach(function (r) {
        var l = Store.items[r.id];
        if (!Store.dirty[r.id] && (!l || new Date(r.updated_at) > new Date(l.updated_at))) { Store.items[r.id] = { id: r.id, kind: r.kind, data: r.data, deleted: r.deleted, updated_at: r.updated_at }; changed = true; }
        if (r.updated_at > max) max = r.updated_at;
      });
      self.lastPull = max; LS.setItem("es.lastPull", max); Store.save();
      self.busy = false; self.lastError = pushErr; self.setDot(pushErr ? "err" : "ok");
      if (changed) self.hooks.onDataChanged();
      Live.start();
    }).catch(function (e) {
      self.busy = false; self.lastError = String((e && e.message) || e || "error").slice(0, 300);
      self.setDot(self.session ? "err" : ""); console.warn("sync", e);
    }));
  }
};

// Realtime (#40): one Supabase Realtime channel per account. A change to one of the
// user's rows (another device, another tab) triggers the normal pull, so the
// conflict rule and the space filter stay in one place. Only INSERT and UPDATE are
// subscribed: those are checked against RLS; DELETE events are not, and the apps
// never hard-delete. After a dropped connection it reconnects and pulls to catch up.
// Reminders when Estudio is closed (#41): this browser's Web Push subscription, saved
// for the signed-in account. The server sends each reminder once; while this is on, the
// page does not show its own reminders, so nothing appears twice.
var Push = {
  supported: function () { return "serviceWorker" in navigator && "PushManager" in window && "Notification" in window; },
  owner: function () { return Sync.session ? Sync.session.user.id + ":" + Sync.space() : ""; },
  on: function () { return !!Sync.session && LS.getItem("es.push") === this.owner(); },
  device: function (sub) {
    var j = sub.toJSON(), tz = "UTC";
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"; } catch (e) { }
    var lang = (LS.getItem("es.lang") || "en").slice(0, 2);
    return { user_id: Sync.session.user.id, space: Sync.space(), endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, tz: tz, lang: ["en", "es", "pt"].indexOf(lang) >= 0 ? lang : "en" };
  },
  save: function (sub) {
    var body = this.device(sub);
    return Sync.refresh().then(function () {
      var h = Sync.headers(true); h.Prefer = "resolution=merge-duplicates,return=minimal";
      return fetch(CFG.supabaseUrl + "/rest/v1/push_devices?on_conflict=user_id,space,endpoint", { method: "POST", headers: h, body: JSON.stringify(body) });
    }).then(function (r) { if (!r.ok) throw new Error("Error " + r.status); LS.setItem("es.pushAt", String(Date.now())); });
  },
  enable: function () {
    var self = this;
    if (!this.supported() || !Sync.session) return Promise.reject(new Error("unsupported"));
    return Notification.requestPermission().then(function (p) {
      if (p !== "granted") throw new Error("denied");
      return navigator.serviceWorker.ready;
    }).then(function (reg) {
      return reg.pushManager.getSubscription().then(function (sub) {
        if (sub) return sub;
        return fetch(CFG.supabaseUrl + "/functions/v1/reminders", { headers: { apikey: CFG.supabaseKey } })
          .then(function (r) { if (!r.ok) throw new Error("Error " + r.status); return r.json(); })
          .then(function (j) {
            // Bytes work in every browser; some only accept a BufferSource here.
            var b = atob(j.publicKey.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((j.publicKey.length + 3) % 4));
            var key = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) key[i] = b.charCodeAt(i);
            return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key }).catch(function (e) {
              // The browser's own push service refused (off in Brave by default, missing in some
              // Chromium builds, blocked by privacy settings). Not a connection problem.
              console.warn("push subscribe", e && e.name, e && e.message);
              var err = new Error("push_service"); err.cause = e; throw err;
            });
          });
      });
    }).then(function (sub) { return self.save(sub); }).then(function () { LS.setItem("es.push", self.owner()); });
  },
  disable: function () {
    var self = this;
    return this.subscription().then(function (sub) {
      if (!sub) return;
      var endpoint = sub.endpoint;
      return Sync.refresh().then(function () {
        return fetch(CFG.supabaseUrl + "/rest/v1/push_devices?endpoint=eq." + encodeURIComponent(endpoint) + "&space=eq." + Sync.space(), { method: "DELETE", headers: Sync.headers(true) });
      }).then(function () { return sub.unsubscribe(); });
    }).then(function () { LS.removeItem("es.push"); LS.removeItem("es.pushAt"); self.changed(); });
  },
  // On sign out or account deletion: stop this browser getting that account's reminders.
  // The row is deleted with the still valid token; unsubscribing also makes the push
  // service reject the old endpoint, so the server drops it even if the delete is lost.
  forget: function () {
    if (!this.on()) return;
    LS.removeItem("es.push"); LS.removeItem("es.pushAt");
    var h = Sync.headers(true), space = Sync.space();
    this.subscription().then(function (sub) {
      if (!sub) return;
      fetch(CFG.supabaseUrl + "/rest/v1/push_devices?endpoint=eq." + encodeURIComponent(sub.endpoint) + "&space=eq." + space, { method: "DELETE", headers: h }).catch(function () { });
      return sub.unsubscribe();
    }).catch(function () { });
  },
  subscription: function () {
    if (!this.supported()) return Promise.resolve(null);
    return navigator.serviceWorker.getRegistration().then(function (reg) { return reg ? reg.pushManager.getSubscription() : null; });
  },
  // Once a day, re-save the subscription: keeps the time zone and language current and
  // notices when the browser dropped it.
  check: function () {
    var self = this;
    if (!this.on() || Date.now() - +(LS.getItem("es.pushAt") || 0) < 864e5) return;
    this.subscription().then(function (sub) {
      if (sub) return self.save(sub);
      LS.removeItem("es.push"); self.changed();
    }).catch(function () { });
  },
  changed: function () { }
};

var Live = {
  ws: null, key: "", ref: 0, beat: null, retry: 0, wait: null,
  send: function (topic, event, payload) {
    if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify({ topic: topic, event: event, payload: payload, ref: String(++this.ref) }));
  },
  topic: function () { return "realtime:items-" + this.key.replace(/[^a-z0-9-]/gi, "-"); },
  start: function () {
    var s = Sync.session;
    if (!s || !CFG.supabaseUrl || !window.WebSocket || !navigator.onLine) return;
    var key = s.user.id + ":" + Sync.space();
    if (this.ws && this.key === key) return;
    this.close(); // keeps the retry count: a join after a drop must catch up
    var self = this, uid = s.user.id, ws;
    this.key = key;
    try { ws = new WebSocket(CFG.supabaseUrl.replace(/^http/, "ws") + "/realtime/v1/websocket?apikey=" + encodeURIComponent(CFG.supabaseKey) + "&vsn=1.0.0"); }
    catch (e) { this.later(); return; }
    this.ws = ws;
    ws.onopen = function () {
      var on = function (event) { return { event: event, schema: "public", table: "items", filter: "user_id=eq." + uid }; };
      self.send(self.topic(), "phx_join", {
        config: { broadcast: { self: false }, presence: { key: "" }, postgres_changes: [on("INSERT"), on("UPDATE")], private: false },
        access_token: Sync.session && Sync.session.access_token
      });
      self.beat = setInterval(function () { self.send("phoenix", "heartbeat", {}); }, 25000);
    };
    ws.onmessage = function (m) {
      var msg; try { msg = JSON.parse(m.data); } catch (e) { return; }
      if (msg.event === "phx_reply" && msg.payload && msg.payload.status === "ok" && msg.topic === self.topic()) {
        if (self.retry) Sync.soon(200); // back after a drop: catch up on what was missed
        self.retry = 0;
      } else if (msg.event === "postgres_changes") {
        var row = msg.payload && msg.payload.data && msg.payload.data.record;
        if (!row || row.space === Sync.space()) Sync.soon(250);
      } else if (msg.event === "phx_error" || msg.event === "phx_close") {
        ws.close();
      }
    };
    ws.onclose = function () { if (self.ws === ws) { self.clean(); self.later(); } };
    ws.onerror = function () { };
  },
  // Exponential backoff up to 30 s; the next successful join pulls.
  later: function () {
    var self = this;
    clearTimeout(this.wait);
    this.retry = Math.min(this.retry + 1, 6);
    this.wait = setTimeout(function () { self.start(); }, Math.min(30000, 1000 * Math.pow(2, this.retry - 1)));
  },
  token: function () {
    if (this.ws && Sync.session) this.send(this.topic(), "access_token", { access_token: Sync.session.access_token });
  },
  clean: function () { clearInterval(this.beat); this.beat = null; this.ws = null; },
  close: function () {
    clearTimeout(this.wait);
    var ws = this.ws; this.clean(); this.key = "";
    if (ws) { ws.onclose = null; try { ws.close(); } catch (e) { } }
  },
  stop: function () { this.close(); this.retry = 0; }
};
Sync.live = Live;
Sync.push = Push;
window.addEventListener("online", function () { Live.start(); });

export { Sync };
