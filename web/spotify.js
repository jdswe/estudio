/* Spotify connect and playback control for the web app. Uses the Authorization
   Code flow with PKCE (no client secret in the browser) and the Web API to read
   and control an existing Spotify device. Exposes window.SPOTIFY. */
(function () {
  "use strict";
  var LS = window.localStorage;
  var CFG = window.ESTUDIO_CONFIG || {};
  var KEY = "es.spotify";
  var OAUTH = "es.spotify.oauth";
  var REDIRECT = location.origin + location.pathname;
  var SCOPES = "user-read-playback-state user-modify-playback-state user-read-currently-playing";

  function clientId() { return CFG.spotifyClientId || ""; }
  function configured() { return !!clientId(); }
  function tokens() { try { return JSON.parse(LS.getItem(KEY) || "null"); } catch (e) { return null; } }
  function save(t) { LS.setItem(KEY, JSON.stringify(t)); }

  function b64url(bytes) {
    var s = ""; for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function random(n) { var b = new Uint8Array(n); crypto.getRandomValues(b); return b64url(b); }
  function form(obj) { return new URLSearchParams(obj).toString(); }

  /** Starts the PKCE flow: the verifier stays here, only its challenge travels. */
  function connect() {
    if (!configured()) return Promise.reject(new Error("not_configured"));
    var verifier = random(48), state = "spotify:" + random(8);
    try { sessionStorage.setItem(OAUTH, JSON.stringify({ verifier: verifier, state: state })); } catch (e) { }
    return crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier)).then(function (buf) {
      location.href = "https://accounts.spotify.com/authorize?client_id=" + encodeURIComponent(clientId()) +
        "&response_type=code&redirect_uri=" + encodeURIComponent(REDIRECT) +
        "&scope=" + encodeURIComponent(SCOPES) +
        "&code_challenge_method=S256&code_challenge=" + b64url(new Uint8Array(buf)) +
        "&state=" + encodeURIComponent(state);
    });
  }

  /** Handles the redirect back from Spotify. Returns true when the URL was a Spotify callback. */
  function callback() {
    var q = new URLSearchParams(location.search), code = q.get("code"), state = q.get("state"), err = q.get("error");
    if (!state || state.indexOf("spotify:") !== 0) return Promise.resolve(false);
    history.replaceState(null, "", location.pathname);
    var saved = {};
    try { saved = JSON.parse(sessionStorage.getItem(OAUTH) || "{}"); sessionStorage.removeItem(OAUTH); } catch (e) { }
    if (err || !code || state !== saved.state) {
      setTimeout(function () { UI.toast(err === "access_denied" ? T("sp_cancelled") : T("sp_error"), 4000); }, 300);
      return Promise.resolve(true);
    }
    return fetch("https://accounts.spotify.com/api/token", {
      method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: form({ client_id: clientId(), grant_type: "authorization_code", code: code, redirect_uri: REDIRECT, code_verifier: saved.verifier }),
    }).then(function (r) { return r.json(); }).then(function (j) {
      if (!j.access_token) throw new Error(j.error || "token");
      save({ access: j.access_token, refresh: j.refresh_token, expires: Date.now() + (j.expires_in || 3600) * 1000 });
      setTimeout(function () { UI.toast(T("sp_connected"), 3000); }, 300);
      return true;
    }).catch(function () { setTimeout(function () { UI.toast(T("sp_error"), 4000); }, 300); return true; });
  }

  function refresh() {
    var t = tokens();
    if (!t || !t.refresh) return Promise.reject(new Error("no_session"));
    return fetch("https://accounts.spotify.com/api/token", {
      method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: form({ client_id: clientId(), grant_type: "refresh_token", refresh_token: t.refresh }),
    }).then(function (r) { return r.json(); }).then(function (j) {
      if (!j.access_token) throw new Error(j.error || "refresh");
      save({ access: j.access_token, refresh: j.refresh_token || t.refresh, expires: Date.now() + (j.expires_in || 3600) * 1000 });
    });
  }

  function api(path, opts) {
    opts = opts || {};
    var t = tokens();
    if (!t) return Promise.reject(new Error("no_session"));
    function go() {
      var h = Object.assign({ Authorization: "Bearer " + tokens().access }, opts.headers || {});
      return fetch("https://api.spotify.com/v1" + path, Object.assign({}, opts, { headers: h })).then(function (r) {
        if (r.status === 401) return refresh().then(go);
        if (r.status === 429) throw new Error("rate");
        if (r.status === 204) return {};
        return r.json().catch(function () { return {}; }).then(function (j) {
          if (!r.ok) throw new Error((j.error && j.error.message) || "api");
          return j;
        });
      });
    }
    if (t.expires - Date.now() < 60000) return refresh().then(go);
    return go();
  }

  function player() { return api("/me/player"); }

  /** action: play, pause, next or prev. */
  function control(action) {
    var map = { play: ["PUT", "/me/player/play"], pause: ["PUT", "/me/player/pause"], next: ["POST", "/me/player/next"], prev: ["POST", "/me/player/previous"] };
    var m = map[action];
    if (!m) return Promise.reject(new Error("action"));
    return api(m[1], { method: m[0] });
  }

  function disconnect() { LS.removeItem(KEY); }

  window.SPOTIFY = { configured: configured, connect: connect, callback: callback, player: player, control: control, disconnect: disconnect, tokens: tokens };
})();
