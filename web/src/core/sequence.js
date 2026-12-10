/* Mermaid sequence diagrams as data, for visual editing (#102). Pure: no DOM, no Mermaid.
 *
 * Same contract as core/flowchart.js: the code is the source of truth. parseSequence() understands
 * participant declarations and messages; every other line (notes, loops, alt/else, activate,
 * autonumber, boxes, comments...) is kept verbatim and in place. writeSequence() regenerates only the
 * understood lines. */

var ID = "[\\p{L}\\p{N}_]+";
// Longest arrows first so "-->>" wins over "-->" and "->>".
var ARROWS = ["<<-->>", "<<->>", "-->>", "->>", "-->", "->", "--x", "-x", "--)", "-)"];
/** The arrows the visual editor offers: call, reply, async, lost. Parsed files may hold the others. */
var EDITABLE_ARROWS = ["->>", "-->>", "-)", "-x"];
var KINDS = ["participant", "actor"];

var HEADER = /^sequenceDiagram\s*$/;
var DECL = new RegExp("^(participant|actor)\\s+(" + ID + ")(?:\\s+as\\s+(.+?))?\\s*$", "u");
var MSG = new RegExp("^(" + ID + ")\\s*(" + ARROWS.map(function (a) { return a.replace(/[()]/g, "\\$&"); }).join("|") + ")([+-]?)\\s*(" + ID + ")\\s*:(.*)$", "u");

// Mermaid ends a statement at ";" in sequence diagrams; "#59;" is how a label keeps one.
function decode(s) { return s.replace(/#59;/g, ";"); }
function encode(s) { return String(s).replace(/[\r\n]+/g, " ").replace(/;/g, "#59;"); }

/** The sequence diagram in [code], or null when it is not one. */
function parseSequence(code) {
  var src = String(code || "").replace(/\r\n?/g, "\n").split("\n");
  var m = { header: -1, lines: [], parts: {}, order: [], msgs: {}, seq: 0 };
  function touch(id) {
    if (!m.parts[id]) { m.parts[id] = { label: id, kind: "participant", explicit: false }; m.order.push(id); }
    return m.parts[id];
  }
  for (var i = 0; i < src.length; i++) {
    var text = src[i], t = text.trim(), indent = /^\s*/.exec(text)[0];
    if (m.header < 0) {
      if (HEADER.test(t)) { m.header = m.lines.length; m.lines.push({ t: "header", text: text }); }
      else m.lines.push({ t: "raw", text: text });
      continue;
    }
    var d = DECL.exec(t);
    if (d && !m.parts[d[2]]) {
      // A second declaration of the same id is unusual; it stays raw so the first one rules.
      var p = touch(d[2]);
      p.kind = d[1]; p.label = d[3] ? decode(d[3]) : d[2]; p.explicit = true; p.alias = !!d[3];
      m.lines.push({ t: "part", id: d[2], indent: indent });
      continue;
    }
    var g = MSG.exec(t);
    if (g) {
      touch(g[1]); touch(g[4]);
      var id = ++m.seq;
      m.msgs[id] = { from: g[1], to: g[4], arrow: g[2], act: g[3], text: decode(g[5].trim()) };
      m.lines.push({ t: "msg", id: id, indent: indent });
      continue;
    }
    m.lines.push({ t: "raw", text: text });
  }
  return m.header < 0 ? null : m;
}

function writeSequence(m) {
  return m.lines.map(function (l) {
    if (l.t === "header" || l.t === "raw") return l.text;
    if (l.t === "part") {
      var p = m.parts[l.id];
      return l.indent + p.kind + " " + l.id + (p.alias || p.label !== l.id ? " as " + encode(p.label) : "");
    }
    var g = m.msgs[l.id];
    return l.indent + g.from + g.arrow + g.act + g.to + ": " + encode(g.text);
  }).join("\n");
}

/** Message ids in the order Mermaid draws them (the order of their lines). */
function messageOrder(m) {
  return m.lines.filter(function (l) { return l.t === "msg"; }).map(function (l) { return l.id; });
}

/**
 * Lines Mermaid draws as messages but the model doesn't understand (an id it can't read, say). When
 * there are any, the drawn messages can't be matched to the model by position, so the editor
 * leaves messages unclickable rather than guess.
 */
function unreadMessages(m) {
  return m.lines.filter(function (l, i) {
    return l.t === "raw" && i > m.header && /^[^%:]*?(->|-x|-\))/.test(l.text.trim()) && !/^note\b/i.test(l.text.trim());
  }).length;
}

/** Lines only the code editor can change (blank lines and comments don't count). */
function codeOnlyLines(m) {
  return m.lines.filter(function (l, i) { return l.t === "raw" && i > m.header && l.text.trim() && !/^%%/.test(l.text.trim()); }).length;
}

function stmtIndent(m) {
  for (var i = 0; i < m.lines.length; i++) if (m.lines[i].t === "part" || m.lines[i].t === "msg") return m.lines[i].indent;
  return "  ";
}

// Declarations go after the last top-level one, or right after the header.
function declAt(m) {
  var at = m.header + 1;
  m.lines.forEach(function (l, i) { if (l.t === "part") at = i + 1; });
  return at;
}

// Gives every participant a declaration line, in drawing order, so declaring one doesn't reorder them.
function declareAll(m) {
  var at = declAt(m), ind = stmtIndent(m), add = [];
  m.order.forEach(function (id) { if (!m.parts[id].explicit) { m.parts[id].explicit = true; add.push({ t: "part", id: id, indent: ind }); } });
  m.lines.splice.apply(m.lines, [at, 0].concat(add));
}

function newId(m, base) {
  var i = m.order.length + 1;
  while (m.parts[base + i]) i++;
  return base + i;
}

function addParticipant(m, label, kind) {
  declareAll(m);
  var id = newId(m, "P");
  m.parts[id] = { label: String(label), kind: KINDS.indexOf(kind) >= 0 ? kind : "participant", explicit: true };
  m.order.push(id);
  m.lines.splice(declAt(m), 0, { t: "part", id: id, indent: stmtIndent(m) });
  return id;
}

function updateParticipant(m, id, ch) {
  var p = m.parts[id];
  if (!p) return;
  if (!p.explicit) declareAll(m);
  if (ch.label != null) { p.label = String(ch.label); p.alias = p.label !== id; }
  if (ch.kind && KINDS.indexOf(ch.kind) >= 0) p.kind = ch.kind;
}

function removeParticipant(m, id) {
  if (!m.parts[id]) return;
  delete m.parts[id];
  m.order = m.order.filter(function (x) { return x !== id; });
  Object.keys(m.msgs).forEach(function (k) { var g = m.msgs[k]; if (g.from === id || g.to === id) delete m.msgs[k]; });
  m.lines = m.lines.filter(function (l) { return !(l.t === "part" && l.id === id) && !(l.t === "msg" && !m.msgs[l.id]); });
}

/** Adds a message at the end of the diagram (after any trailing notes or blocks). */
function addMessage(m, from, to, text, arrow) {
  if (!m.parts[from] || !m.parts[to]) return null;
  var id = ++m.seq;
  m.msgs[id] = { from: from, to: to, arrow: ARROWS.indexOf(arrow) >= 0 ? arrow : "->>", act: "", text: String(text || "") };
  var at = m.lines.length;
  while (at > m.header + 1 && m.lines[at - 1].t === "raw" && !m.lines[at - 1].text.trim()) at--;
  m.lines.splice(at, 0, { t: "msg", id: id, indent: stmtIndent(m) });
  return id;
}

function updateMessage(m, id, ch) {
  var g = m.msgs[id];
  if (!g) return;
  if (ch.text != null) g.text = String(ch.text);
  if (ch.from && m.parts[ch.from]) g.from = ch.from;
  if (ch.to && m.parts[ch.to]) g.to = ch.to;
  if (ch.arrow && ARROWS.indexOf(ch.arrow) >= 0) g.arrow = ch.arrow;
}

function removeMessage(m, id) {
  delete m.msgs[id];
  m.lines = m.lines.filter(function (l) { return !(l.t === "msg" && l.id === id); });
}

/** Swaps a message with the previous (-1) or next (+1) one; each keeps its line's place and indent. */
function moveMessage(m, id, dir) {
  var slots = [];
  m.lines.forEach(function (l, i) { if (l.t === "msg") slots.push(i); });
  var k = slots.findIndex(function (i) { return m.lines[i].id === id; }), j = k + dir;
  if (k < 0 || j < 0 || j >= slots.length) return false;
  var a = m.lines[slots[k]], b = m.lines[slots[j]], t = a.id;
  a.id = b.id; b.id = t;
  return true;
}

export {
  ARROWS, EDITABLE_ARROWS, KINDS, addMessage, addParticipant, codeOnlyLines, messageOrder, moveMessage, parseSequence,
  removeMessage, removeParticipant, unreadMessages, updateMessage, updateParticipant, writeSequence,
};
