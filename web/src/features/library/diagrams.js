/* Mermaid rendering for the library: loads Mermaid on first use and draws diagrams and the
   mermaid code blocks inside Markdown notes. */
import { T } from "../../core/i18n.js";
import { $$ } from "../../shared/ui/dom.js";
import { THEME } from "../../shared/ui/theme.js";

const theme = THEME.theme;

var mermaidP = null, mermaidN = 0;

function loadMermaid() {
  if (!mermaidP) mermaidP = import("https://cdn.jsdelivr.net/npm/mermaid@11.4.1/dist/mermaid.esm.min.mjs").then(function (m) { return m.default; });
  return mermaidP.then(function (mm) {
    var dark = document.documentElement.getAttribute("data-theme") === "dark";
    mm.initialize({ startOnLoad: false, securityLevel: "strict", theme: dark ? "dark" : "default", fontFamily: "Geist, system-ui, sans-serif", themeVariables: { primaryColor: dark ? "#1d1b2e" : "#efedff", primaryBorderColor: getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#7c6cff", lineColor: dark ? "#8b8b96" : "#52525b" } });
    return mm;
  });
}

function renderMermaid(box, code) {
  if (!box) return;
  var my = ++mermaidN; box.setAttribute("data-n", my);
  loadMermaid().then(function (mm) { return mm.render("mmd" + my, code); }).then(function (r) {
    if (box.getAttribute("data-n") == my) { box.innerHTML = r.svg; box.classList.remove("err"); }
  }).catch(function (err) {
    if (box.getAttribute("data-n") == my) { box.classList.add("err"); var m = box.querySelector(".mmd-err") || document.createElement("div"); m.className = "mmd-err"; m.textContent = T("diagram_err") + " " + String((err && err.message) || err).split("\n")[0].slice(0, 160); if (!m.parentNode) box.appendChild(m); }
    var junk = document.getElementById("dmmd" + my); if (junk) junk.remove();
  });
}

function renderMdDiagrams(root) { $$('pre[data-lang="mermaid"]', root || document).forEach(function (pre) { var d = document.createElement("div"); d.className = "mmd"; pre.replaceWith(d); renderMermaid(d, pre.textContent); }); }

export { loadMermaid, mermaidN, mermaidP, renderMdDiagrams, renderMermaid };
