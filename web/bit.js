/* Bit, the mascot: the SVG with its moods, the greeting overlay and the pointer gaze.
   Exposes window.BIT. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var T = window.T, Timer = window.TIMER, S = window.S, Q = window.Q, Sync = window.Sync, I18N = window.I18N;
  var esc = window.U.esc;
  var tasksLate = Q.tasksLate, tasksToday = Q.tasksToday, nextItem = Q.nextItem, pomosToday = Q.pomosToday;
  var botSeq = 0;
  function botSVG(state) {
    var gid = "bitg" + (++botSeq);
    return '<svg class="bot ' + (state || "") + '" viewBox="0 0 120 120" aria-hidden="true">' +
      '<defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#c4b5fd"/><stop offset=".55" stop-color="#7c6cff"/><stop offset="1" stop-color="#f0abfc"/></linearGradient></defs>' +
      '<ellipse cx="60" cy="112" rx="28" ry="4" fill="#000" opacity=".25"/><g class="body">' +
      '<line x1="60" y1="22" x2="60" y2="11" stroke="#7c6cff" stroke-width="3" stroke-linecap="round"/>' +
      '<circle class="antenna-tip" cx="60" cy="8" r="5" fill="#f0abfc"/>' +
      '<rect x="16" y="22" width="88" height="72" rx="26" fill="url(#' + gid + ')"/><rect x="26" y="33" width="68" height="48" rx="16" fill="#12101f"/>' +
      '<g class="eyes-normal"><rect class="eye" x="40" y="47" width="10" height="14" rx="5" fill="#ede9fe"/><rect class="eye" x="70" y="47" width="10" height="14" rx="5" fill="#ede9fe"/></g>' +
      '<g class="eyes-happy" fill="none" stroke="#86efac" stroke-width="4" stroke-linecap="round"><path d="M39 57 l6 -7 l6 7"/><path d="M69 57 l6 -7 l6 7"/></g>' +
      '<g class="eyes-focus" stroke="#ede9fe" stroke-width="4" stroke-linecap="round"><line x1="38" y1="54" x2="52" y2="52"/><line x1="68" y1="52" x2="82" y2="54"/></g>' +
      '<g class="eyes-sleep" fill="none" stroke="#8a96ab" stroke-width="3.5" stroke-linecap="round"><path d="M39 52 q6 6 12 0"/><path d="M69 52 q6 6 12 0"/></g>' +
      '<path class="mouth-normal" d="M52 68 q8 5 16 0" fill="none" stroke="#c4b5fd" stroke-width="3" stroke-linecap="round"/><path class="mouth-happy" d="M50 66 q10 10 20 0 z" fill="#f0abfc"/>' +
      '<g class="headset"><path d="M14 58 q0 -46 46 -46 q46 0 46 46" fill="none" stroke="#e4e4e7" stroke-width="4"/><rect x="8" y="50" width="12" height="22" rx="5" fill="#e4e4e7"/><rect x="100" y="50" width="12" height="22" rx="5" fill="#e4e4e7"/></g>' +
      '<rect x="8" y="52" width="8" height="16" rx="4" fill="#5b4fd6"/><rect x="104" y="52" width="8" height="16" rx="4" fill="#5b4fd6"/></g>' +
      '<g class="wave-arm"><path d="M96 78 Q103 77 108 70" fill="none" stroke="#7c6cff" stroke-width="4" stroke-linecap="round"/><circle cx="112" cy="65" r="6" fill="#f0abfc"/></g>' +
      '<g class="zzz" fill="#8a96ab" font-size="14" font-weight="700"><text x="96" y="20">z</text><text x="106" y="10">z</text></g></svg>';
  }
  // Short Bit greeting; tap, any key or the button skips it.
  // welcomeOnce: the first load of a browser session (#46). welcome(html): always, e.g. right
  // after signing in (#86). [title] is trusted HTML: callers escape any user text in it.
  function welcomeOnce(title) {
    var seen = false;
    try { seen = !!sessionStorage.getItem("es.welcomed"); sessionStorage.setItem("es.welcomed", "1"); } catch (e) { }
    if (seen) return;
    welcome(title);
  }
  function welcome(title) {
    try { sessionStorage.setItem("es.welcomed", "1"); } catch (e) { }
    var old = document.querySelector(".welcome"); if (old) old.remove();
    var reduced = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    var el = document.createElement("div");
    el.className = "welcome" + (reduced ? " still" : "");
    el.setAttribute("role", "status");
    el.innerHTML = '<div class="welcome-in">' + botSVG("happy") + '<div class="welcome-title">' + (title || T("welcome")) + '</div>' +
      '<button type="button" class="btn ghost small welcome-skip">' + T("skip") + "</button></div>";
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
  function refreshBots() { var st = currentBotState(); $$(".bot").forEach(function (b) { if (b.closest && b.closest(".welcome")) return; b.setAttribute("class", "bot " + st); }); }
  // Bit follows the pointer with its eyes (still with reduced motion).
  var gazeFrame = 0;
  document.addEventListener("pointermove", function (e) {
    if (gazeFrame) return;
    gazeFrame = requestAnimationFrame(function () {
      gazeFrame = 0;
      if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      $$(".bot").forEach(function (b) {
        var r = b.getBoundingClientRect(); if (!r.width) return;
        var dx = Math.max(-2.4, Math.min(2.4, (e.clientX - (r.left + r.width / 2)) / r.width * 9));
        var dy = Math.max(-1.8, Math.min(1.8, (e.clientY - (r.top + r.height / 2)) / r.height * 7));
        $$(".eyes-normal,.eyes-happy,.eyes-focus,.eyes-sleep", b).forEach(function (g) {
          g.setAttribute("transform", "translate(" + dx.toFixed(2) + " " + dy.toFixed(2) + ")");
        });
      });
    });
  }, { passive: true });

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

  window.BIT = { botSVG: botSVG, currentBotState: currentBotState, refreshBots: refreshBots, celebrate: celebrate, welcomeOnce: welcomeOnce, welcome: welcome,
    greeting: greeting, userName: userName, firstName: firstName, botLine: botLine, quote: quote };
})();
