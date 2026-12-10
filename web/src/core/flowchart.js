/* Mermaid flowcharts as data, for visual editing (#102). Pure: no DOM, no Mermaid.
 *
 * The code stays the source of truth. parseFlowchart() reads the subset it understands (node
 * declarations and edges, one statement per line) and keeps every other line verbatim and in place:
 * subgraphs, styles, classes, clicks, comments, frontmatter. writeFlowchart() regenerates only the
 * understood statements, so a visual edit never drops what the editor can't show. */

var SHAPES = [
  // [name, open, close]; longer delimiters first so "([" wins over "(".
  ["stadium", "([", "])"], ["subroutine", "[[", "]]"], ["cylinder", "[(", ")]"], ["circle", "((", "))"],
  ["hexagon", "{{", "}}"], ["rect", "[", "]"], ["round", "(", ")"], ["diamond", "{", "}"], ["flag", ">", "]"],
];
/** The shapes the visual editor offers; parsed files may also hold the others, which are kept. */
var EDITABLE_SHAPES = ["rect", "round", "stadium", "diamond", "circle"];
var DIRS = ["TD", "TB", "BT", "LR", "RL"];

var HEADER = /^(flowchart|graph)(?:\s+(TB|TD|BT|RL|LR))?\s*;?\s*$/i;
var ID = /^[\p{L}\p{N}_]+/u;
// Lines the editor leaves alone: blocks, styling, interaction, accessibility, multi-node "&".
var RAW = /^(%%|subgraph\b|end\b|classDef\b|class\b|style\b|linkStyle\b|click\b|direction\b|accTitle\b|accDescr\b)|:::|@\{|&/;
var LINK = /^(<?)(-{2,}|={2,}|-\.+-)(>|o|x)?/;
var TEXT_LINK = /^(--|==|-\.)\s+([^|]+?)\s+(-{2,}[->ox]?|={2,}[=>ox]?|\.-+[>ox]?)(?=\s|$|[\p{L}\p{N}_])/u;

function unquote(s) { return s.replace(/#quot;/g, '"'); }

/** Reads a node reference at the start of [s]: { id, shape?, label?, rest } or null. */
function readRef(s) {
  var m = ID.exec(s);
  if (!m) return null;
  var id = m[0], rest = s.slice(id.length);
  for (var i = 0; i < SHAPES.length; i++) {
    var open = SHAPES[i][1], close = SHAPES[i][2];
    if (rest.indexOf(open) !== 0) continue;
    var body = rest.slice(open.length), label, end;
    if (body[0] === '"') {
      var q = body.indexOf('"', 1);
      if (q < 0 || body.slice(q + 1, q + 1 + close.length) !== close) return null;
      label = body.slice(1, q); end = q + 1 + close.length;
    } else {
      var c = body.indexOf(close);
      if (c < 0) return null;
      label = body.slice(0, c); end = c + close.length;
      if (/["[\](){}]/.test(label)) return null; // nested delimiters: not ours to rewrite
    }
    return { id: id, shape: SHAPES[i][0], label: unquote(label.trim()), rest: body.slice(end) };
  }
  return { id: id, rest: rest };
}

/** Reads a link at the start of [s]: { link, label, rest } or null. */
function readLink(s) {
  var t = TEXT_LINK.exec(s);
  if (t) return { link: textLinkArrow(t[1], t[3]), label: unquote(t[2].replace(/^"(.*)"$/, "$1")), rest: s.slice(t[0].length) };
  var m = LINK.exec(s);
  if (!m) return null;
  var rest = s.slice(m[0].length), label = "";
  var p = /^\s*\|\s*("?)(.*?)\1\s*\|/.exec(rest);
  if (p) { label = unquote(p[2]); rest = rest.slice(p[0].length); }
  return { link: m[0], label: label, rest: rest };
}

// "-- text -->" is the same edge as "-->|text|"; keep the arrow, drop the split form.
function textLinkArrow(open, close) {
  if (open === "-.") return "-." + close.replace(/^\./, "");
  return close;
}

/** One statement line ("A[x] --> B{y} -->|z| C"), or null when it is not one we can rewrite. */
function readStatement(line) {
  var s = line.replace(/;\s*$/, "").trim(), refs = [], links = [];
  var r = readRef(s);
  if (!r) return null;
  refs.push(r); s = r.rest.trim();
  while (s) {
    var l = readLink(s);
    if (!l) return null;
    s = l.rest.trim();
    r = readRef(s);
    if (!r) return null;
    links.push(l); refs.push(r); s = r.rest.trim();
  }
  return { refs: refs, links: links };
}

/** The flowchart in [code], or null when it is not a flowchart. */
function parseFlowchart(code) {
  var src = String(code || "").replace(/\r\n?/g, "\n").split("\n");
  var model = { keyword: "flowchart", dir: "TD", header: -1, lines: [], nodes: {}, order: [], edges: [], seq: 0 };
  function touch(ref) {
    var n = model.nodes[ref.id];
    if (!n) { n = model.nodes[ref.id] = { label: ref.id, shape: "rect", explicit: false }; model.order.push(ref.id); }
    if (ref.shape) { n.shape = ref.shape; n.label = ref.label; n.explicit = true; }
  }
  for (var i = 0; i < src.length; i++) {
    var text = src[i], t = text.trim();
    if (model.header < 0) {
      var h = HEADER.exec(t);
      if (h) { model.keyword = h[1]; model.dir = (h[2] || "TD").toUpperCase(); model.header = model.lines.length; model.lines.push({ t: "header" }); }
      else model.lines.push({ t: "raw", text: text });
      continue;
    }
    var st = !t || RAW.test(t) ? null : readStatement(t);
    if (!st) { model.lines.push({ t: "raw", text: text }); continue; }
    var line = { t: "stmt", indent: /^\s*/.exec(text)[0], nodes: [], edges: [] };
    st.refs.forEach(touch);
    if (!st.links.length) line.nodes.push(st.refs[0].id);
    st.links.forEach(function (l, k) {
      var e = { id: ++model.seq, from: st.refs[k].id, to: st.refs[k + 1].id, link: l.link, label: l.label };
      model.edges.push(e); line.edges.push(e.id);
    });
    model.lines.push(line);
  }
  return model.header < 0 ? null : model;
}

// Plain labels stay readable; anything with Mermaid punctuation is quoted.
function labelText(s) { s = String(s); return /^[\p{L}\p{N} ,.¿?¡!'_\-]*$/u.test(s) && s.trim() === s && s ? s : '"' + s.replace(/"/g, "#quot;") + '"'; }

function shapeOf(name) { for (var i = 0; i < SHAPES.length; i++) if (SHAPES[i][0] === name) return SHAPES[i]; return SHAPES[5]; }

/** The Mermaid code for [model]. Unedited models give back equivalent code; raw lines are unchanged. */
function writeFlowchart(model) {
  var declared = {}, out = [];
  function ref(id) {
    var n = model.nodes[id];
    if (!n || declared[id] || !n.explicit) { declared[id] = true; return id; }
    declared[id] = true;
    var sh = shapeOf(n.shape);
    return id + sh[1] + labelText(n.label) + sh[2];
  }
  var edgeById = {};
  model.edges.forEach(function (e) { edgeById[e.id] = e; });
  model.lines.forEach(function (line) {
    if (line.t === "header") { out.push(model.keyword + " " + model.dir); return; }
    if (line.t === "raw") { out.push(line.text); return; }
    line.nodes.forEach(function (id) { if (model.nodes[id]) out.push(line.indent + ref(id)); });
    line.edges.forEach(function (eid) {
      var e = edgeById[eid];
      if (!e) return;
      out.push(line.indent + ref(e.from) + " " + e.link + (e.label ? "|" + labelText(e.label) + "|" : "") + " " + ref(e.to));
    });
  });
  return out.join("\n");
}

// ---------- edits (each mutates the model; the caller writes the code afterwards) ----------

function newId(model) {
  var i = model.order.length + 1;
  while (model.nodes["N" + i]) i++;
  return "N" + i;
}

function appendLine(model) {
  var line = { t: "stmt", indent: "  ", nodes: [], edges: [] };
  // New statements go after the last understood one, so they stay out of trailing style blocks.
  var at = model.lines.length;
  for (var i = model.lines.length - 1; i >= 0; i--) if (model.lines[i].t !== "raw" || i === model.header) { at = i + 1; break; }
  model.lines.splice(at, 0, line);
  return line;
}

function addNode(model, label, shape) {
  var id = newId(model);
  model.nodes[id] = { label: label, shape: EDITABLE_SHAPES.indexOf(shape) >= 0 ? shape : "rect", explicit: true };
  model.order.push(id);
  appendLine(model).nodes.push(id);
  return id;
}

function updateNode(model, id, changes) {
  var n = model.nodes[id];
  if (!n) return;
  if (changes.label != null) n.label = String(changes.label);
  if (changes.shape && SHAPES.some(function (s) { return s[0] === changes.shape; })) n.shape = changes.shape;
  n.explicit = true;
}

function removeNode(model, id) {
  if (!model.nodes[id]) return;
  delete model.nodes[id];
  model.order = model.order.filter(function (x) { return x !== id; });
  model.edges = model.edges.filter(function (e) { return e.from !== id && e.to !== id; });
  prune(model);
}

function addEdge(model, from, to, label) {
  if (!model.nodes[from] || !model.nodes[to]) return null;
  var e = { id: ++model.seq, from: from, to: to, link: "-->", label: label || "" };
  model.edges.push(e);
  appendLine(model).edges.push(e.id);
  return e.id;
}

function updateEdge(model, edgeId, changes) {
  model.edges.forEach(function (e) { if (e.id === edgeId && changes.label != null) e.label = String(changes.label); });
}

function removeEdge(model, edgeId) {
  model.edges = model.edges.filter(function (e) { return e.id !== edgeId; });
  prune(model);
}

function setDirection(model, dir) { if (DIRS.indexOf(dir) >= 0) model.dir = dir; }

// Drops references to deleted nodes and edges, and statement lines left empty.
function prune(model) {
  var live = {};
  model.edges.forEach(function (e) { live[e.id] = true; });
  model.lines = model.lines.filter(function (line, i) {
    if (line.t !== "stmt") return true;
    line.nodes = line.nodes.filter(function (id) { return model.nodes[id]; });
    line.edges = line.edges.filter(function (id) { return live[id]; });
    return line.nodes.length || line.edges.length;
  });
  model.header = model.lines.findIndex(function (l) { return l.t === "header"; });
}

/** Lines that only the code editor can change (blank lines and comments don't count). */
function codeOnlyLines(model) {
  return model.lines.filter(function (l, i) { return l.t === "raw" && i > model.header && l.text.trim() && !/^%%/.test(l.text.trim()); }).length;
}

/** The node behind an SVG node id ("flowchart-A-0"), or null. */
function nodeFromSvgId(model, svgId) {
  var m = /^flowchart-(.+)-\d+$/.exec(String(svgId || ""));
  return m && model.nodes[m[1]] ? m[1] : null;
}

/**
 * Matches the SVG edge ids ("L_A_B_3", in drawing order) to the model's edges. Mermaid numbers all
 * edges with one counter, including those in code-only lines, so the match uses the endpoints and,
 * for repeated pairs, their order. Unmatched ids (edges only the code knows) give null.
 */
function mapEdgeIds(model, svgIds) {
  var used = {};
  return svgIds.map(function (sid) {
    for (var i = 0; i < model.edges.length; i++) {
      var e = model.edges[i], prefix = "L_" + e.from + "_" + e.to + "_";
      if (!used[e.id] && sid.indexOf(prefix) === 0 && /^\d+$/.test(sid.slice(prefix.length))) { used[e.id] = true; return e.id; }
    }
    return null;
  });
}

export {
  DIRS, EDITABLE_SHAPES, addEdge, addNode, codeOnlyLines, mapEdgeIds, nodeFromSvgId, parseFlowchart, removeEdge, removeNode,
  setDirection, updateEdge, updateNode, writeFlowchart,
};
