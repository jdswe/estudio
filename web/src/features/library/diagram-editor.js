/* Visual editing for Mermaid flowcharts (#102).
 *
 * Visual mode is the drawn diagram made clickable: select a box or an arrow and edit it in the panel
 * above. Mermaid keeps doing the layout. Every edit goes through core/flowchart.js and is saved as
 * code, which stays the source of truth; lines the model doesn't understand are kept as they are. */
import {
  EDITABLE_SHAPES, addEdge, addNode, codeOnlyLines, mapEdgeIds, nodeFromSvgId, parseFlowchart, removeEdge,
  removeNode, setDirection, updateEdge, updateNode, writeFlowchart,
} from "../../core/flowchart.js";
import { T } from "../../core/i18n.js";
import { Store } from "../../core/store.js";
import { U } from "../../core/util.js";
import { $, $$, LS } from "../../shared/ui/dom.js";
import { ICONS } from "../../shared/ui/icons.js";
import { renderMermaid } from "./diagrams.js";

const esc = U.esc;
const icon = ICONS.icon;

// The open diagram and what is selected in it: { node: id } or { edge: id } (edge ids come from the parse).
var DG = { id: null, sel: null };

function visualPicked() { return LS.getItem("es.dgmode") === "visual"; }

/** The Code / Visual switch for the diagram toolbar; Visual only for flowcharts. */
function diagramModeSwitch(code) {
  var can = !!parseFlowchart(code), vis = can && visualPicked();
  return '<div class="seg mini dg-seg" role="group">' +
    '<button class="' + (vis ? "" : "on") + '" data-action="dg-mode" data-m="code" aria-pressed="' + !vis + '">' + icon("code") + T("dg_code") + "</button>" +
    '<button class="' + (vis ? "on" : "") + '" data-action="dg-mode" data-m="visual" aria-pressed="' + vis + '"' +
    (can ? "" : ' disabled title="' + esc(T("dg_only_flow")) + '"') + ">" + icon("workflow") + T("dg_visual") + "</button></div>";
}

/** Draws the open diagram; in Visual mode, makes it clickable and fills the panel. */
function drawDiagram() {
  var dv = $("#diagView"), dc = $("#diagCode"), ed = dv && dv.closest(".dged");
  if (!dv || !dc || !ed) return;
  var id = ed.getAttribute("data-id");
  if (DG.id !== id) { DG.id = id; DG.sel = null; }
  var model = parseFlowchart(dc.value), visual = !!model && visualPicked();
  ed.classList.toggle("visual", visual);
  $$(".dg-seg button", ed).forEach(function (b) {
    var on = (b.getAttribute("data-m") === "visual") === visual;
    b.classList.toggle("on", on); b.setAttribute("aria-pressed", on);
    if (b.getAttribute("data-m") === "visual") { b.disabled = !model; b.title = model ? "" : T("dg_only_flow"); }
  });
  if (!visual) DG.sel = null;
  if (DG.sel && !selected(model)) DG.sel = null;
  panel(model, visual);
  renderMermaid(dv, dc.value).then(function (drawn) { if (drawn && visual) decorate(dv, model); });
}

// The selected node or edge in [model], or null when it no longer exists.
function selected(model) {
  if (!DG.sel || !model) return null;
  if (DG.sel.node) return model.nodes[DG.sel.node] ? { node: DG.sel.node, n: model.nodes[DG.sel.node] } : null;
  var e = model.edges.filter(function (x) { return x.id === DG.sel.edge; })[0];
  return e ? { edge: e.id, e: e } : null;
}

// Tags the drawn boxes and arrows with what they are in the model, so clicks can find them.
function decorate(dv, model) {
  var svg = dv.querySelector("svg");
  if (!svg) return;
  $$("g.node", svg).forEach(function (g) {
    var id = nodeFromSvgId(model, g.id);
    if (!id) return;
    g.setAttribute("data-dg-node", id); g.setAttribute("tabindex", "0"); g.setAttribute("role", "button");
    g.setAttribute("aria-label", model.nodes[id].label);
  });
  var paths = $$("g.edgePaths > path", svg), labels = $$("g.edgeLabels > g.edgeLabel", svg);
  mapEdgeIds(model, paths.map(function (p) { return p.id; })).forEach(function (eid, i) {
    if (eid == null) return;
    // A wide invisible copy of the line makes thin arrows easy to hit.
    var hit = paths[i].cloneNode(false);
    hit.removeAttribute("id"); hit.removeAttribute("marker-end"); hit.removeAttribute("marker-start"); hit.removeAttribute("style");
    hit.setAttribute("class", "dg-hit"); hit.setAttribute("data-dg-edge", eid);
    paths[i].setAttribute("data-dg-line", eid);
    paths[i].parentNode.appendChild(hit);
    if (labels[i]) labels[i].setAttribute("data-dg-edge", eid);
  });
  mark();
}

// Highlights the selection on the drawing.
function mark() {
  $$("#diagView .dg-on").forEach(function (x) { x.classList.remove("dg-on"); });
  if (!DG.sel) return;
  var q = DG.sel.node ? '[data-dg-node="' + cssId(DG.sel.node) + '"]' : '[data-dg-line="' + DG.sel.edge + '"]';
  $$("#diagView " + q).forEach(function (x) { x.classList.add("dg-on"); });
}

function cssId(s) { return String(s).replace(/["\\]/g, "\\$&"); }

function shapeOptions(cur) {
  var list = EDITABLE_SHAPES.indexOf(cur) >= 0 ? EDITABLE_SHAPES : EDITABLE_SHAPES.concat([cur]);
  return list.map(function (s) { return '<option value="' + s + '"' + (s === cur ? " selected" : "") + ">" + esc(T("dg_shape_" + s) || s) + "</option>"; }).join("");
}

// The panel above the drawing: global actions, then the selected box or arrow.
function panel(model, visual) {
  var p = $("#dgPanel");
  if (!p) return;
  if (!visual) { p.innerHTML = ""; return; }
  var raw = codeOnlyLines(model), s = selected(model), html =
    '<div class="dg-row"><button class="btn ghost small" data-action="dg-add">' + icon("plus") + T("dg_add") + "</button>" +
    '<select id="dgDir" class="small-sel" aria-label="' + esc(T("dg_dir")) + '">' +
    ["TD", "LR"].map(function (d) { return '<option value="' + d + '"' + ((model.dir === d || (d === "TD" && model.dir === "TB")) ? " selected" : "") + ">" + T("dg_dir_" + d.toLowerCase()) + "</option>"; }).join("") +
    "</select>" + (raw ? '<span class="small muted dg-raw">' + esc(T("dg_code_only").replace("{n}", raw)) + "</span>" : "") + "</div>";
  if (s && s.node) {
    var others = model.order.filter(function (x) { return x !== s.node && model.nodes[x]; });
    html += '<div class="dg-row dg-sel" role="group" aria-label="' + esc(T("dg_box")) + '">' +
      '<input id="dgLabel" class="dg-in" value="' + esc(s.n.label) + '" aria-label="' + esc(T("dg_text")) + '" placeholder="' + esc(T("dg_text")) + '">' +
      '<select id="dgShape" class="small-sel" aria-label="' + esc(T("dg_shape")) + '">' + shapeOptions(s.n.shape) + "</select>" +
      '<button class="btn ghost small" data-action="dg-next">' + icon("plus") + T("dg_next") + "</button>" +
      (others.length ? '<select id="dgConnect" class="small-sel" aria-label="' + esc(T("dg_connect")) + '"><option value="">' + esc(T("dg_connect")) + "</option>" +
        others.map(function (x) { return '<option value="' + esc(x) + '">→ ' + esc(model.nodes[x].label) + "</option>"; }).join("") + "</select>" : "") +
      '<button class="btn ghost small icon-only" data-action="dg-del" title="' + esc(T("delete")) + '" aria-label="' + esc(T("delete")) + '">' + icon("trash") + "</button></div>";
  } else if (s && s.edge) {
    html += '<div class="dg-row dg-sel" role="group" aria-label="' + esc(T("dg_arrow")) + '">' +
      '<span class="small muted">' + esc(model.nodes[s.e.from] ? model.nodes[s.e.from].label : s.e.from) + " → " + esc(model.nodes[s.e.to] ? model.nodes[s.e.to].label : s.e.to) + "</span>" +
      '<input id="dgLabel" class="dg-in" value="' + esc(s.e.label) + '" aria-label="' + esc(T("dg_arrow_text")) + '" placeholder="' + esc(T("dg_arrow_text")) + '">' +
      '<button class="btn ghost small icon-only" data-action="dg-del" title="' + esc(T("delete")) + '" aria-label="' + esc(T("delete")) + '">' + icon("trash") + "</button></div>";
  } else {
    html += '<div class="dg-row"><span class="small muted">' + T("dg_hint") + "</span></div>";
  }
  p.innerHTML = html;
}

// Runs one edit on a fresh parse of the code, saves the new code and redraws.
function apply(edit) {
  var dc = $("#diagCode"), n = DG.id && Store.get(DG.id);
  if (!dc || !n) return;
  var model = parseFlowchart(dc.value);
  if (!model) return;
  var next = edit(model);
  if (next !== undefined) DG.sel = next;
  var code = writeFlowchart(model);
  if (code === dc.value) { drawDiagram(); return; }
  dc.value = code;
  Store.put("diagram", Object.assign({}, n.data, { code: code }), n.id);
  var sv = $("#noteSaved"); if (sv) sv.textContent = T("saved");
  drawDiagram();
}

function select(sel) {
  DG.sel = sel;
  mark();
  panel(parseFlowchart(($("#diagCode") || {}).value || ""), true);
  var f = $("#dgLabel");
  if (f && sel) { f.focus(); f.select(); }
}

const diagramActions = {
  "dg-mode": function (el) {
    LS.setItem("es.dgmode", el.getAttribute("data-m") === "visual" ? "visual" : "code");
    drawDiagram();
  },
  "dg-add": function () { apply(function (m) { return { node: addNode(m, T("dg_new_box"), "rect") }; }); focusLabel(); },
  "dg-next": function () {
    var from = DG.sel && DG.sel.node;
    if (!from) return;
    apply(function (m) { var id = addNode(m, T("dg_new_box"), "rect"); addEdge(m, from, id, ""); return { node: id }; });
    focusLabel();
  },
  "dg-del": function () {
    var sel = DG.sel;
    if (!sel) return;
    apply(function (m) { if (sel.node) removeNode(m, sel.node); else removeEdge(m, sel.edge); return null; });
  },
};

function focusLabel() { var f = $("#dgLabel"); if (f) { f.focus(); f.select(); } }

// Field edits apply when they are committed (change), not on every key, so the drawing doesn't flicker.
function bindDiagramEvents() {
  document.addEventListener("change", function (e) {
    var t = e.target, sel = DG.sel;
    if (t.id === "dgDir") apply(function (m) { setDirection(m, t.value); });
    else if (t.id === "dgLabel" && sel) apply(function (m) { if (sel.node) updateNode(m, sel.node, { label: t.value }); else updateEdge(m, sel.edge, { label: t.value }); });
    else if (t.id === "dgShape" && sel && sel.node) apply(function (m) { updateNode(m, sel.node, { shape: t.value }); });
    else if (t.id === "dgConnect" && sel && sel.node && t.value) apply(function (m) { addEdge(m, sel.node, t.value, ""); });
  });
  document.addEventListener("keydown", function (e) {
    if (e.target.id === "dgLabel" && e.key === "Enter") { e.preventDefault(); e.target.blur(); return; }
    var g = e.target.closest && e.target.closest("[data-dg-node]");
    if (g && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); select({ node: g.getAttribute("data-dg-node") }); }
  });
  document.addEventListener("click", function (e) {
    var dv = e.target.closest && e.target.closest("#diagView");
    if (!dv || !dv.closest(".dged.visual")) return;
    var hit = e.target.closest("[data-dg-node],[data-dg-edge]");
    if (!hit) { if (DG.sel) select(null); return; }
    if (hit.hasAttribute("data-dg-node")) select({ node: hit.getAttribute("data-dg-node") });
    else select({ edge: +hit.getAttribute("data-dg-edge") });
  });
}

export { bindDiagramEvents, diagramActions, diagramModeSwitch, drawDiagram };
