/* Music player and panel: lofi tracks, live radio and the Spotify controls.
   Exposes window.MUSIC. app.js fills MUSIC.hooks.onRender. */
(function () {
  "use strict";
  var LS = window.localStorage, Lofi = window.Lofi, S = window.S, setS = window.setS, T = window.T;
  var q = function (s, r) { return (r || document).querySelector(s); };
  var qa = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var hooks = { onRender: function () { } };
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
    return '<div class="player' + (big ? " big" : "") + '"><div class="cover' + (on ? " on" : "") + '">' + (on ? eqHTML() : ICONS.icon("music")) + '</div>' +
      '<div class="np"><b>' + U.esc(np.t) + "</b><span>" + U.esc(np.s) + "</span></div>" +
      '<div class="pctl"><button class="btn ghost icon-only small" data-action="m-prev" title="Previous">' + ICONS.icon("left") + "</button>" +
      '<button class="btn icon-only play-btn" data-action="m-play" title="Play / pause">' + ICONS.icon(on ? "pause" : "play") + "</button>" +
      '<button class="btn ghost icon-only small" data-action="m-next" title="Next">' + ICONS.icon("right") + "</button></div></div>" +
      '<div class="vol-row">' + ICONS.icon("volume") + '<input type="range" min="0" max="1" step="0.02" value="' + Lofi.volume + '" data-action="vol" aria-label="' + T("vol") + '"><span class="vol-n" data-voln>' + Math.round(Lofi.volume * 100) + "</span></div>";
  }
  function panelHTML() {
    var tr = Lofi.tracks.map(function (n, i) { var on = radioIdx < 0 && Lofi.track === i; return '<button class="m-item' + (on ? " on" : "") + '" data-action="m-track" data-i="' + i + '">' + (on && Lofi.playing ? eqHTML() : '<span class="m-n">' + (i + 1) + "</span>") + "<span>" + U.esc(n) + "</span></button>"; }).join("");
    var st = STATIONS.map(function (x, i) { var on = radioIdx === i; return '<button class="m-item' + (on ? " on" : "") + '" data-action="m-radio" data-i="' + i + '">' + (on ? eqHTML() : ICONS.icon("radio")) + "<span>" + U.esc(x[2]) + "<small>" + U.esc(x[1]) + "</small></span></button>"; }).join("");
    var sp;
    if (!window.SPOTIFY || !SPOTIFY.configured()) sp = '<div class="mp-sec">Spotify</div><p class="sp-note">' + T("sp_not_configured") + "</p>";
    else if (!SPOTIFY.tokens()) sp = '<div class="mp-sec">Spotify</div><button class="btn ghost block" data-action="sp-connect">' + ICONS.icon("music") + T("sp_connect") + "</button>";
    else sp = '<div class="mp-sec">Spotify</div><div class="sp-block"><span class="sp-now" id="spNow">' + T("loading") + '</span><div class="sp-ctrl">' +
      '<button class="btn ghost small icon-only" data-action="sp-prev" aria-label="' + T("sp_prev") + '" title="' + T("sp_prev") + '">' + ICONS.icon("left") + "</button>" +
      '<button class="btn primary small icon-only" data-action="sp-toggle" id="spToggle" aria-label="play">' + ICONS.icon("play") + "</button>" +
      '<button class="btn ghost small icon-only" data-action="sp-next" aria-label="' + T("sp_next") + '" title="' + T("sp_next") + '">' + ICONS.icon("skip") + "</button>" +
      '<button class="btn ghost small" data-action="sp-disconnect">' + T("sp_disconnect") + "</button></div></div>";
    return '<div class="mp-head"><b>' + T("music") + '</b><button class="btn ghost icon-only small" data-action="music-panel">' + ICONS.icon("x") + "</button></div>" +
      playerHTML(true) +
      sp +
      '<div class="mp-sec">' + T("bit_tracks") + ' <span class="muted">· offline</span></div><div class="m-list">' + tr + "</div>" +
      '<div class="mp-sec">' + T("live_radio") + ' <span class="muted">· YouTube</span>' + (radioIdx >= 0 ? '<button class="btn ghost small" data-action="radio-stop" style="margin-left:auto">' + ICONS.icon("x") + T("radio_stop") + '</button>' : '') + "</div><div class=\"m-list\">" + st + "</div>" +
      '<button class="btn ghost block' + (Lofi.rain ? " on" : "") + '" data-action="rain" style="margin-top:12px">' + ICONS.icon("rain") + T("rain") + "</button>";
  }
  // Spotify: read the current player once the panel exists, then keep the controls honest.
  var spState = null;
  function spRefresh() {
    if (!window.SPOTIFY || !SPOTIFY.tokens()) return;
    SPOTIFY.player().then(function (p) {
      spState = p && p.item ? p : null;
      var now = q("#spNow"); if (!now) return;
      if (!spState) now.textContent = T("sp_no_device");
      else now.textContent = spState.item.name + " · " + (spState.item.artists || []).map(function (a) { return a.name; }).join(", ");
      var b = q("#spToggle"); if (b) { b.innerHTML = ICONS.icon(spState && spState.is_playing ? "pause" : "play"); b.setAttribute("aria-label", spState && spState.is_playing ? "pause" : "play"); }
    }).catch(function (e) {
      var now = q("#spNow"); if (!now) return;
      now.textContent = e.message === "rate" ? T("sp_rate") : e.message === "no_session" ? T("sp_no_session") : T("sp_error");
    });
  }
  function spCmd(a) {
    SPOTIFY.control(a).then(function () { setTimeout(spRefresh, 350); }).catch(function (e) {
      UI.toast(e.message === "rate" ? T("sp_rate") : /device/i.test(e.message) ? T("sp_no_device") : T("sp_error"), 4000);
    });
  }
  function musicUI() {
    var on = anyPlaying();
    var b = q("#tbMusic"); if (b) { b.classList.toggle("on", on); b.innerHTML = on ? eqHTML() : ICONS.icon("music"); b.title = T("music"); b.setAttribute("aria-label", T("music")); b.setAttribute("aria-pressed", on ? "true" : "false"); }
    var pn = q("#musicPanel"); if (pn && panelOn) { pn.innerHTML = panelHTML(); spRefresh(); }
    var fp = q("#focusPlayer"); if (fp) fp.innerHTML = playerHTML(false);
    var r = q("#btnRain"); if (r) r.classList.toggle("on", Lofi.rain);
  }
  function togglePanel(force) {
    panelOn = force === undefined ? !panelOn : force;
    var pn = q("#musicPanel");
    if (!pn) { pn = document.createElement("div"); pn.id = "musicPanel"; pn.className = "mpanel hidden"; document.body.appendChild(pn); }
    pn.classList.toggle("hidden", !panelOn);
    if (panelOn) { pn.innerHTML = panelHTML(); spRefresh(); }
  }
  function radioCmd(func, args) { var f = q("#radioFrame iframe"); if (f) try { f.contentWindow.postMessage(JSON.stringify({ event: "command", func: func, args: args || [] }), "*"); } catch (e) { } }
  function playRadio(i) {
    var fr = q("#radioFrame");
    if (Lofi.playing) Lofi.stop();
    radioIdx = i;
    fr.innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + STATIONS[i][0] + '?autoplay=1&playsinline=1&enablejsapi=1" title="' + U.esc(STATIONS[i][2]) + '" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>';
    var f = q("iframe", fr); f.addEventListener("load", function () { setTimeout(function () { radioCmd("setVolume", [Math.round(Lofi.volume * 100)]); }, 900); });
    musicUI();
  }
  function stopRadio() { radioIdx = -1; q("#radioFrame").innerHTML = ""; musicUI(); }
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
    qa("[data-voln]").forEach(function (n) { n.textContent = Math.round(v * 100); });
    qa('input[data-action="vol"]').forEach(function (n) { if (+n.value !== v) n.value = v; });
  }
  function toggleFullscreen() {
    var d = document, el = d.documentElement;
    try {
      if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d);
      else if (el.requestFullscreen) el.requestFullscreen({ navigationUI: "hide" }).catch(function () { UI.toast(T("t_fs_install")); });
      else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
      else UI.toast(T("t_fs_ios"));
    } catch (e) { UI.toast(T("t_fs_na")); }
  }

  var MUSIC = {
    musicUI: musicUI, togglePanel: togglePanel, musicToggle: musicToggle, musicStep: musicStep,
    setVol: setVol, playerHTML: playerHTML, stopRadio: stopRadio,
    pick: function (i) { if (radioIdx >= 0) stopRadio(); Lofi.setTrack(i); if (!Lofi.playing) Lofi.play(); saveMusic(); musicUI(); },
    station: function (i) { if (radioIdx === i) stopRadio(); else playRadio(i); },
    spotifyOff: function () { if (window.SPOTIFY) SPOTIFY.disconnect(); spState = null; musicUI(); },
    isOpen: function () { return panelOn; },
    spotifyToggle: function () { spCmd(spState && spState.is_playing ? "pause" : "play"); },
    spotifyStep: function (a) { spCmd(a); }
  };

  MUSIC.hooks = hooks;
  window.MUSIC = MUSIC;
})();
