/* Mermaid class diagrams as data, for visual editing (#102). Pure: no DOM, no Mermaid.
 *
 * Same contract as core/flowchart.js, core/sequence.js and core/er.js: the code is the source of truth.
 * parseClass() understands class declarations ("class A" and "class A { members }") and relations
 * ("A \"1\" <|-- \"*\" B : label"); everything else (annotations, generics, notes, styles, namespaces,
 * "A : +member" lines, a block it can't read) is kept verbatim and in place. writeClass() regenerates only
 * what it understood. Members are kept as the text the user wrote ("+int id", "+login() bool"). */

var ID_SRC = "[\\p{L}\\p{N}_]+";
var HEADER = /^classDiagram(-v2)?\s*$/;
// Longest tokens first, so "..|>" is not read as "..".
var ARROWS = ["<|--", "--|>", "<|..", "..|>", "*--", "--*", "o--", "--o", "-->", "<--", "..>", "<..", "--", ".."];
var KINDS = ["<|--", "*--", "o--", "-->", "--", "..>", "..|>", ".."];
var ARROW_SRC = ARROWS.map(function (a) { return a.replace(/[|*.]/g, "\\$&"); }).join("|");
var REL = new RegExp("^(" + ID_SRC + ")\\s*(?:\"([^\"]*)\"\\s*)?(" + ARROW_SRC + ")\\s*(?:\"([^\"]*)\"\\s*)?(" + ID_SRC + ")\\s*(?::\\s*(.*?))?\\s*$", "u");
var DECL = new RegExp("^class\\s+(" + ID_SRC + ")\\s*$", "u");
var BLOCK_OPEN = new RegExp("^class\\s+(" + ID_SRC + ")\\s*\\{\\s*$", "u");
var ANY_CLASS = new RegExp("^class\\s+(" + ID_SRC + ")", "u");
var MEMBER_OF = new RegExp("^(" + ID_SRC + ")\\s*:", "u");

/** The class diagram in [code], or null when it is not one. */
function parseClass(code) {
  var src = String(code || "").replace(/\r\n?/g, "\n").split("\n");
  var m = { header: -1, lines: [], cls: {}, order: [], rels: {}, seq: 0, locked: {} };
  function touch(id) {
    if (!m.cls[id]) { m.cls[id] = { members: [] }; m.order.push(id); }
    return m.cls[id];
  }
  for (var i = 0; i < src.length; i++) {
    var text = src[i], t = text.trim(), indent = /^\s*/.exec(text)[0];
    if (m.header < 0) {
      if (HEADER.test(t)) { m.header = m.lines.length; m.lines.push({ t: "header", text: text }); }
      else m.lines.push({ t: "raw", text: text });
      continue;
    }
    var r = REL.exec(t);
    if (r) {
      touch(r[1]); touch(r[5]);
      var id = ++m.seq;
      m.rels[id] = { from: r[1], to: r[5], arrow: r[3], fromCard: r[2] || "", toCard: r[4] || "", label: r[6] || "" };
      m.lines.push({ t: "rel", id: id, indent: indent });
      continue;
    }
    var d = DECL.exec(t);
    if (d && !m.cls[d[1]]) {
      touch(d[1]);
      m.lines.push({ t: "cls", id: d[1], indent: indent, inner: indent + "  " });
      continue;
    }
    var b = BLOCK_OPEN.exec(t);
    if (b && !(m.cls[b[1]] && hasLine(m, b[1]))) {
      // Read the whole block; a comment or a nested brace leaves it as raw text.
      var members = [], j = i + 1, ok = true;
      for (; j < src.length && src[j].trim() !== "}"; j++) {
        var mt = src[j].trim();
        if (!mt) continue;
        if (/[{}]/.test(mt) || /^%%/.test(mt)) { ok = false; break; }
        members.push(mt);
      }
      if (ok && j < src.length) {
        touch(b[1]).members = members;
        m.lines.push({ t: "cls", id: b[1], indent: indent, inner: /^\s*/.exec(src[i + 1] || "")[0] || indent + "  " });
        i = j;
        continue;
      }
    }
    // A class written some other way ("class A~T~ {", "class A[\"x\"]", "A : +m") keeps its members as code.
    var lk = ANY_CLASS.exec(t) || MEMBER_OF.exec(t);
    if (lk) m.locked[lk[1]] = true;
    m.lines.push({ t: "raw", text: text });
  }
  return m.header < 0 ? null : m;
}

function hasLine(m, id) { return m.lines.some(function (l) { return l.t === "cls" && l.id === id; }); }

function card(s) { return s ? '"' + String(s).replace(/"/g, "'") + '"' : ""; }

function writeClass(m) {
  var out = [];
  m.lines.forEach(function (l) {
    if (l.t === "header" || l.t === "raw") { out.push(l.text); return; }
    if (l.t === "rel") {
      var r = m.rels[l.id];
      out.push(l.indent + [r.from, card(r.fromCard), r.arrow, card(r.toCard), r.to].filter(Boolean).join(" ") + (r.label ? " : " + r.label : ""));
      return;
    }
    var c = m.cls[l.id];
    if (!c.members.length) { out.push(l.indent + "class " + l.id); return; }
    out.push(l.indent + "class " + l.id + " {");
    c.members.forEach(function (x) { out.push(l.inner + x); });
    out.push(l.indent + "}");
  });
  return out.join("\n");
}

/** Relation ids in the order Mermaid draws them (the order of their lines). */
function relOrder(m) { return m.lines.filter(function (l) { return l.t === "rel"; }).map(function (l) { return l.id; }); }

/** Raw lines that look like relations: when there are any, drawn lines can't be matched by position. */
function unreadRels(m) {
  var arrow = new RegExp("(" + ARROW_SRC + ")");
  return m.lines.filter(function (l, i) { return l.t === "raw" && i > m.header && arrow.test(l.text) && !/^\s*%%/.test(l.text); }).length;
}

/** Lines only the code editor can change (blank lines and comments don't count). */
function codeOnlyLines(m) {
  return m.lines.filter(function (l, i) { return l.t === "raw" && i > m.header && l.text.trim() && !/^%%/.test(l.text.trim()); }).length;
}

/** The class behind an SVG node id ("classId-NAME-<n>"), or null. */
function classFromSvgId(m, svgId) {
  var x = /^classId-(.+)-\d+$/.exec(String(svgId || ""));
  return x && m.cls[x[1]] ? x[1] : null;
}

// ---------- edits ----------

/** A valid, unused class name from what the user typed, or null. */
function className(m, typed, except) {
  var s = String(typed || "").trim().replace(/\s+/g, "_").replace(/[^\p{L}\p{N}_]/gu, "");
  if (!s || (s !== except && m.cls[s])) return null;
  return s;
}
function oneLine(s) { return String(s == null ? "" : s).replace(/[\r\n{}]+/g, " ").replace(/\s{2,}/g, " ").trim(); }

function stmtIndent(m) {
  for (var i = 0; i < m.lines.length; i++) if (m.lines[i].t === "rel" || m.lines[i].t === "cls") return m.lines[i].indent;
  return "  ";
}

// New classes and relations go after the last understood statement, before trailing raw lines.
function insertAt(m) {
  for (var i = m.lines.length - 1; i >= 0; i--) if (m.lines[i].t !== "raw" || i === m.header) return i + 1;
  return m.lines.length;
}

function ensureLine(m, id) {
  if (hasLine(m, id)) return;
  var ind = stmtIndent(m);
  m.lines.splice(insertAt(m), 0, { t: "cls", id: id, indent: ind, inner: ind + "  " });
}

/** Whether the class's members can be edited visually (it isn't also written in a way kept as text). */
function membersEditable(m, id) { return !!m.cls[id] && !m.locked[id]; }

function addClass(m, base) {
  var name = className(m, base) || "Class", id = name, n = 2;
  while (m.cls[id]) id = name + n++;
  m.cls[id] = { members: [] };
  m.order.push(id);
  ensureLine(m, id);
  return id;
}

/** Renames a class everywhere the model knows it; returns the new id, or null when the name is invalid or taken. */
function renameClass(m, id, typed) {
  var to = className(m, typed, id);
  if (!m.cls[id] || !to || m.locked[id]) return null;
  if (to === id) return id;
  m.cls[to] = m.cls[id]; delete m.cls[id];
  m.order = m.order.map(function (x) { return x === id ? to : x; });
  Object.keys(m.rels).forEach(function (k) { var r = m.rels[k]; if (r.from === id) r.from = to; if (r.to === id) r.to = to; });
  m.lines.forEach(function (l) { if (l.t === "cls" && l.id === id) l.id = to; });
  return to;
}

function removeClass(m, id) {
  if (!m.cls[id] || m.locked[id]) return;
  delete m.cls[id];
  m.order = m.order.filter(function (x) { return x !== id; });
  Object.keys(m.rels).forEach(function (k) { var r = m.rels[k]; if (r.from === id || r.to === id) delete m.rels[k]; });
  m.lines = m.lines.filter(function (l) { return !(l.t === "cls" && l.id === id) && !(l.t === "rel" && !m.rels[l.id]); });
}

function addMember(m, id, text) {
  if (!membersEditable(m, id)) return -1;
  ensureLine(m, id);
  m.cls[id].members.push(oneLine(text) || "+field");
  return m.cls[id].members.length - 1;
}

/** Changes a member's text; an empty text removes it. */
function updateMember(m, id, i, text) {
  if (!membersEditable(m, id) || i < 0 || i >= m.cls[id].members.length) return;
  var s = oneLine(text);
  if (s) m.cls[id].members[i] = s; else m.cls[id].members.splice(i, 1);
}

function removeMember(m, id, i) { if (membersEditable(m, id)) m.cls[id].members.splice(i, 1); }

function addRel(m, from, to, arrow) {
  if (!m.cls[from] || !m.cls[to]) return null;
  var id = ++m.seq;
  m.rels[id] = { from: from, to: to, arrow: ARROWS.indexOf(arrow) >= 0 ? arrow : "-->", fromCard: "", toCard: "", label: "" };
  m.lines.splice(insertAt(m), 0, { t: "rel", id: id, indent: stmtIndent(m) });
  return id;
}

function updateRel(m, id, ch) {
  var r = m.rels[id];
  if (!r) return;
  if (ch.from && m.cls[ch.from]) r.from = ch.from;
  if (ch.to && m.cls[ch.to]) r.to = ch.to;
  if (ch.arrow && ARROWS.indexOf(ch.arrow) >= 0) r.arrow = ch.arrow;
  if (ch.fromCard != null) r.fromCard = oneLine(ch.fromCard).replace(/"/g, "'");
  if (ch.toCard != null) r.toCard = oneLine(ch.toCard).replace(/"/g, "'");
  if (ch.label != null) r.label = oneLine(ch.label);
}

function removeRel(m, id) {
  delete m.rels[id];
  m.lines = m.lines.filter(function (l) { return !(l.t === "rel" && l.id === id); });
}

export {
  ARROWS, KINDS, addClass, addMember, addRel, classFromSvgId, codeOnlyLines, membersEditable, parseClass, relOrder, removeClass,
  removeMember, removeRel, renameClass, unreadRels, updateMember, updateRel, writeClass,
};
