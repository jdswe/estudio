/* Date and time helpers shared by the web app. Exposes window.U. */
(function () {
  "use strict";
    function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
    var COLORS = ["#7c6cff", "#f472b6", "#22c55e", "#f59e0b", "#38bdf8", "#ef4444", "#a78bfa", "#14b8a6"];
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
  window.U = {
    esc: esc, COLORS: COLORS, pad: pad, dkey: dkey, hm: hm, parseDay: parseDay, addDays: addDays, mmss: mmss, toMin: toMin,
    fromMin: fromMin, dur: dur, fmt: fmt, dayName: dayName, longDate: longDate, cap: cap, relDay: relDay,
  };
})();
