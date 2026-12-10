// Renders the diagram the app sends and reports back {height} or {error} over the "estudio"
// message channel, which the app only accepts from its own asset origin (#134).
// Same Mermaid version and options as the web (web/src/features/library/diagrams.js).
"use strict";
let n = 0;

function post(msg) { if (window.estudio) window.estudio.postMessage(JSON.stringify(msg)); }

window.renderDiagram = async function (code, dark, accent) {
  const my = ++n;
  mermaid.initialize({
    startOnLoad: false,
    securityLevel: "strict",
    theme: dark ? "dark" : "default",
    fontFamily: "system-ui, sans-serif",
    themeVariables: {
      primaryColor: dark ? "#1d1b2e" : "#efedff",
      primaryBorderColor: accent || "#7c6cff",
      lineColor: dark ? "#8b8b96" : "#52525b",
    },
  });
  const out = document.getElementById("out");
  try {
    const r = await mermaid.render("mmd" + my, code);
    if (my !== n) return;
    out.innerHTML = r.svg;
    requestAnimationFrame(() => post({ height: Math.ceil(out.getBoundingClientRect().height) }));
  } catch (err) {
    if (my !== n) return;
    out.textContent = "";
    const junk = document.getElementById("dmmd" + my);
    if (junk) junk.remove();
    post({ error: String((err && err.message) || err).split("\n")[0].slice(0, 160) });
  }
};
