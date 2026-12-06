/* Theme: light/dark, background and accent. Exposes window.THEME. */
(function () {
  "use strict";
  var LS = window.localStorage;
  function $(s, r) { return (r || document).querySelector(s); }
    function theme() { return LS.getItem("es.theme") || "system"; }
    var BGS = ["plain", "grid", "dots"], ACCENTS = { violet: "#7c6cff", blue: "#3b82f6", teal: "#14b8a6", green: "#22c55e", orange: "#f97316", pink: "#ec4899" };
    function bgName() { var b = LS.getItem("es.bg"); return BGS.indexOf(b) >= 0 ? b : "dots"; }
    function bgName() { var b = LS.getItem("es.bg"); return BGS.indexOf(b) >= 0 ? b : "dots"; }
    function accentName() { return LS.getItem("es.accent") || "violet"; }
    function applyBg() {
      var h = document.documentElement, b = bgName(); h.setAttribute("data-bg", b); h.setAttribute("data-accent", accentName());
      var L = $("#bgLayer"); if (!L) return;
      if (b === "landscape" && window.Scene) { var ph = Scene.phaseFor(new Date().getHours()); if (L.getAttribute("data-ph") !== ph) { L.setAttribute("data-ph", ph); L.innerHTML = '<div class="bg-scene">' + Scene.art("auto") + "</div>"; } }
      else if (L.getAttribute("data-ph")) { L.removeAttribute("data-ph"); L.innerHTML = "<i></i><i></i><i></i>"; }
    }
    function applyTheme() {
      applyBg();
      var t = theme(); if (t === "system") t = window.matchMedia && matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", t);
      var m = $('meta[name="theme-color"]'); if (m) m.setAttribute("content", t === "light" ? "#f7f7f8" : "#09090b");
    }
    if (window.matchMedia) { try { matchMedia("(prefers-color-scheme: light)").addEventListener("change", applyTheme); } catch (e) { } }
  window.THEME = {
    theme: theme, BGS: BGS, ACCENTS: ACCENTS, bgName: bgName, accentName: accentName,
    applyBg: applyBg, applyTheme: applyTheme,
  };
})();
