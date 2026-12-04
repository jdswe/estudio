/* Escena de fondo: monte Fuji, lago, torii y sakura. El cielo cambia según la hora del día. */
(function () {
  "use strict";

  var PHASES = {
    amanecer: { sky: ["#232650", "#7a5a93", "#e39aa9", "#f8cfae"], far: "#6c5c8f", near: "#4d4373", fuji: "#3b3366", snow: "#f6e7ef", lake: ["#594e86", "#2a2550"], mist: 0.28, sun: { x: 380, y: 610, r: 60, c: "#ffd2b0" } },
    dia: { sky: ["#5f8fc9", "#9fc3e6", "#dbe9f4", "#f6e3ea"], far: "#8ea8cc", near: "#6f8bb5", fuji: "#47608f", snow: "#ffffff", lake: ["#7f9dc6", "#3f5a86"], mist: 0.32, sun: { x: 1260, y: 170, r: 46, c: "#fff6dc" } },
    atardecer: { sky: ["#1f1840", "#6b2f6b", "#d0567a", "#f59a62", "#fbd38a"], far: "#7a3d6e", near: "#4f2752", fuji: "#2b1b3f", snow: "#ffd9cf", lake: ["#8a3f67", "#24163a"], mist: 0.22, sun: { x: 1030, y: 600, r: 78, c: "#ffb36b" } },
    noche: { sky: ["#03040c", "#0a0f2b", "#18204d", "#2a2b5e"], far: "#1b2047", near: "#141838", fuji: "#0e1130", snow: "#c9d1ee", lake: ["#141a3d", "#05060f"], mist: 0.12, moon: { x: 1250, y: 170, r: 44 } }
  };

  function phaseFor(h) {
    if (h >= 5 && h < 8) return "amanecer";
    if (h >= 8 && h < 16) return "dia";
    if (h >= 16 && h < 19) return "atardecer";
    return "noche";
  }

  // números pseudoaleatorios estables (las estrellas no "saltan" al redibujar)
  function rng(seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }

  var FUJI = "M240 720 C450 600 600 470 718 402 L790 392 L882 402 C1000 470 1150 600 1360 720 Z";
  var SNOW = "M718 402 L790 392 L882 402 L976 456 L946 452 L926 474 L901 456 L876 484 L850 461 L822 488 L795 463 L770 486 L745 461 L716 480 L690 456 L624 457 Z";
  var FAR = "M0 720 L0 600 C90 575 170 612 260 590 C350 566 420 626 520 650 C580 664 640 690 700 720 Z M900 720 C980 680 1050 650 1120 640 C1220 626 1290 570 1390 585 C1470 597 1530 560 1600 572 L1600 720 Z";
  var NEAR = "M0 720 L0 668 C80 655 150 690 240 676 C320 664 380 700 460 720 Z M1180 720 C1250 692 1330 676 1420 684 C1500 690 1550 668 1600 672 L1600 720 Z";

  function sceneSVG(name) {
    var p = PHASES[name], i, s = "";
    var stops = p.sky.map(function (c, k) { return '<stop offset="' + (k / (p.sky.length - 1)) + '" stop-color="' + c + '"/>'; }).join("");
    s += '<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" xmlns="http://www.w3.org/2000/svg">';
    s += '<defs><linearGradient id="skyG" x1="0" y1="0" x2="0" y2="1">' + stops + "</linearGradient>";
    s += '<linearGradient id="lakeG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + p.lake[0] + '"/><stop offset="1" stop-color="' + p.lake[1] + '"/></linearGradient>';
    s += '<linearGradient id="mistG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".7" stop-color="#fff" stop-opacity="' + p.mist + '"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>';
    s += '<radialGradient id="glowG"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>';
    s += '<clipPath id="lakeClip"><rect x="0" y="720" width="1600" height="180"/></clipPath></defs>';
    s += '<rect width="1600" height="900" fill="url(#skyG)"/>';
    if (name === "noche") {
      var r = rng(42);
      for (i = 0; i < 110; i++) {
        var x = r() * 1600, y = r() * 560, rad = r() * 1.6 + 0.3;
        s += '<circle class="star" cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" r="' + rad.toFixed(1) + '" fill="#fff" style="animation-delay:' + (r() * 4).toFixed(1) + 's" opacity="' + (0.35 + r() * 0.6).toFixed(2) + '"/>';
      }
      s += '<circle cx="' + p.moon.x + '" cy="' + p.moon.y + '" r="' + p.moon.r * 3.2 + '" fill="url(#glowG)" opacity=".5"/>';
      s += '<circle cx="' + p.moon.x + '" cy="' + p.moon.y + '" r="' + p.moon.r + '" fill="#f3f0e6"/>';
      s += '<circle cx="' + (p.moon.x + 16) + '" cy="' + (p.moon.y - 10) + '" r="' + p.moon.r + '" fill="#0a0f2b" opacity=".85"/>';
    } else {
      s += '<circle cx="' + p.sun.x + '" cy="' + p.sun.y + '" r="' + p.sun.r * 3 + '" fill="url(#glowG)" opacity=".7"/>';
      s += '<circle cx="' + p.sun.x + '" cy="' + p.sun.y + '" r="' + p.sun.r + '" fill="' + p.sun.c + '" opacity=".95"/>';
    }
    // nubes finas
    s += '<g fill="#fff" opacity="' + (name === "noche" ? 0.05 : 0.18) + '"><ellipse class="cloud" cx="300" cy="260" rx="220" ry="10"/><ellipse class="cloud c2" cx="1150" cy="330" rx="260" ry="9"/><ellipse class="cloud" cx="700" cy="200" rx="160" ry="7"/></g>';
    s += '<path d="' + FAR + '" fill="' + p.far + '" opacity=".85"/>';
    s += '<path d="' + FUJI + '" fill="' + p.fuji + '"/>';
    s += '<path d="' + SNOW + '" fill="' + p.snow + '"/>';
    s += '<path d="' + NEAR + '" fill="' + p.near + '"/>';
    s += '<rect x="0" y="600" width="1600" height="130" fill="url(#mistG)"/>';
    // torii en la orilla
    s += '<g fill="#c8323c" transform="translate(470 640)"><rect x="6" y="18" width="7" height="62"/><rect x="51" y="18" width="7" height="62"/><rect x="0" y="26" width="64" height="5"/><path d="M-8 8 Q32 18 72 8 L70 16 Q32 24 -6 16 Z"/></g>';
    // lago con reflejo
    s += '<rect x="0" y="720" width="1600" height="180" fill="url(#lakeG)"/>';
    s += '<g clip-path="url(#lakeClip)" opacity=".28"><g transform="translate(0 1440) scale(1 -1)"><path d="' + FUJI + '" fill="' + p.fuji + '"/><path d="' + SNOW + '" fill="' + p.snow + '"/></g></g>';
    s += '<g stroke="#fff" stroke-linecap="round" opacity=".18">';
    var r2 = rng(7);
    for (i = 0; i < 16; i++) { var lx = r2() * 1500, ly = 735 + r2() * 150, lw = 30 + r2() * 120; s += '<line x1="' + lx.toFixed(0) + '" y1="' + ly.toFixed(0) + '" x2="' + (lx + lw).toFixed(0) + '" y2="' + ly.toFixed(0) + '" stroke-width="2"/>'; }
    s += "</g></svg>";
    return s;
  }

  // rama de cerezo para la esquina
  function branchSVG() {
    var flowers = [[250, 40], [205, 70], [300, 95], [160, 112], [230, 140], [120, 160], [330, 52], [180, 30], [270, 175], [90, 205], [360, 130]];
    var s = '<svg viewBox="0 0 400 260" xmlns="http://www.w3.org/2000/svg"><defs>' +
      '<g id="blossom"><g fill="#f8bfd2">' +
      [0, 72, 144, 216, 288].map(function (a) { return '<ellipse cx="0" cy="-9" rx="6.5" ry="9" transform="rotate(' + a + ')"/>'; }).join("") +
      '</g><circle r="3.2" fill="#e0607e"/></g></defs>' +
      '<path d="M400 0 C340 40 300 60 250 75 C200 90 170 120 120 150 C90 168 60 200 30 240" fill="none" stroke="#3a2630" stroke-width="7" stroke-linecap="round"/>' +
      '<path d="M300 62 C320 90 335 110 360 125 M200 92 C190 60 185 45 175 28 M160 125 C200 140 240 160 268 172 M110 158 C100 180 95 195 88 205" fill="none" stroke="#3a2630" stroke-width="4" stroke-linecap="round"/>';
    flowers.forEach(function (f, i) {
      var sc = 0.8 + (i % 3) * 0.25;
      s += '<use href="#blossom" xlink:href="#blossom" transform="translate(' + f[0] + " " + f[1] + ") scale(" + sc + ") rotate(" + i * 23 + ')"/>';
    });
    return s.replace("<svg ", '<svg xmlns:xlink="http://www.w3.org/1999/xlink" ') + "</svg>";
  }

  function makePetals(n) {
    var box = document.getElementById("petals"); if (!box) return;
    box.innerHTML = "";
    for (var i = 0; i < n; i++) {
      var p = document.createElement("i");
      p.className = "petal";
      p.style.left = Math.random() * 100 + "%";
      p.style.animationDuration = 10 + Math.random() * 10 + "s, " + (3 + Math.random() * 3) + "s";
      p.style.animationDelay = -Math.random() * 20 + "s, " + -Math.random() * 5 + "s";
      var sz = 8 + Math.random() * 8; p.style.width = sz + "px"; p.style.height = sz * 0.75 + "px";
      p.style.opacity = 0.55 + Math.random() * 0.4;
      box.appendChild(p);
    }
  }

  var current = null;
  window.Scene = {
    phaseFor: phaseFor,
    art: function (pref) { return sceneSVG(pref && pref !== "auto" ? pref : phaseFor(new Date().getHours())); },
    branch: branchSVG,
    apply: function (pref, petals) {
      var name = pref && pref !== "auto" ? pref : phaseFor(new Date().getHours());
      var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
      document.body.setAttribute("data-phase", name);
      if (name !== current) {
        current = name;
        document.getElementById("sceneArt").innerHTML = sceneSVG(name);
        var br = document.getElementById("branch"); if (!br.innerHTML) br.innerHTML = branchSVG();
      }
      var want = petals && !reduce ? (window.innerWidth < 600 ? 10 : 16) : 0;
      var box = document.getElementById("petals");
      if (box && box.children.length !== want) makePetals(want);
    },
    fujiOutline: function () {
      return '<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice"><path d="' + FUJI + '" fill="none" stroke="#8fa0d8" stroke-width="2"/><path d="' + SNOW + '" fill="#8fa0d8" opacity=".35"/></svg>';
    }
  };
})();
