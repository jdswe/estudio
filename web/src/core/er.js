/* Mermaid ER (entity-relationship) diagrams as data, for visual editing (#102). Pure: no DOM, no Mermaid.
 *
 * Same contract as core/flowchart.js and core/sequence.js: the code is the source of truth.
 * parseEr() understands relationships ("A ||--o{ B : label") and entity blocks with plain attributes
 * ("type name PK, FK \"comment\""); everything else (aliases, styles, direction, comments, a block
 * with a line it can't read) is kept verbatim and in place. writeEr() regenerates only what it understood. */

var ID_SRC = "[\\p{L}\\p{N}_]+(?:-[\\p{L}\\p{N}_]+)*";
var HEADER = /^erDiagram\s*$/;
var LEFT = { "||": "one", "|o": "zeroOne", "}|": "many", "}o": "zeroMany" };
var RIGHT = { "||": "one", "o|": "zeroOne", "|{": "many", "o{": "zeroMany" };
var CARDS = ["one", "zeroOne", "many", "zeroMany"];
var REL = new RegExp("^(" + ID_SRC + ")\\s*(\\|\\||\\|o|\\}\\||\\}o)(--|\\.\\.)(\\|\\||o\\||\\|\\{|o\\{)\\s*(" + ID_SRC + ")\\s*:\\s*(\"[^\"]*\"|[^\\s\"]+)\\s*$", "u");
var BLOCK_OPEN = new RegExp("^(" + ID_SRC + ")\\s*\\{\\s*$", "u");
var ATTR = /^([\p{L}\p{N}_()[\],.*-]+)\s+([\p{L}\p{N}_*-]+)(?:\s+((?:PK|FK|UK)(?:\s*,\s*(?:PK|FK|UK))*))?(?:\s+"([^"]*)")?\s*$/u;
var KEYS = ["", "PK", "FK", "UK"];

function invert(o) { var r = {}; Object.keys(o).forEach(function (k) { r[o[k]] = k; }); return r; }
var LEFT_TOKEN = invert(LEFT), RIGHT_TOKEN = invert(RIGHT);

/** The ER diagram in [code], or null when it is not one. */
function parseEr(code) {
  var src = String(code || "").replace(/\r\n?/g, "\n").split("\n");
  var m = { header: -1, lines: [], ents: {}, order: [], rels: {}, seq: 0, locked: {} };
  function touch(id) {
    if (!m.ents[id]) { m.ents[id] = { attrs: [], block: false }; m.order.push(id); }
    return m.ents[id];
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
      m.rels[id] = { from: r[1], to: r[5], left: LEFT[r[2]], right: RIGHT[r[4]], dashed: r[3] === "..", label: r[6].replace(/^"(.*)"$/, "$1") };
      m.lines.push({ t: "rel", id: id, indent: indent });
      continue;
    }
    var b = BLOCK_OPEN.exec(t);
    if (b && !(m.ents[b[1]] && m.ents[b[1]].block)) {
      // Read the whole block; any line it can't read leaves the block as raw text.
      var attrs = [], j = i + 1, ok = true;
      for (; j < src.length && src[j].trim() !== "}"; j++) {
        var a = ATTR.exec(src[j].trim());
        if (!src[j].trim()) continue;
        if (!a) { ok = false; break; }
        attrs.push({ type: a[1], name: a[2], key: a[3] ? a[3].replace(/\s+/g, "") : "", comment: a[4] == null ? null : a[4] });
      }
      if (ok && j < src.length) {
        var e = touch(b[1]);
        e.attrs = attrs; e.block = true;
        m.lines.push({ t: "ent", id: b[1], indent: indent, inner: /^\s*/.exec(src[i + 1] || "")[0] || indent + "  " });
        i = j;
        continue;
      }
    }
    // A block kept as text (alias, or a line we can't read) owns that entity's attributes.
    var lk = new RegExp("^(" + ID_SRC + ")\\s*(?:\\[[^\\]]*\\])?\\s*\\{", "u").exec(t);
    if (lk) m.locked[lk[1]] = true;
    m.lines.push({ t: "raw", text: text });
  }
  return m.header < 0 ? null : m;
}

function labelText(s) { s = String(s).replace(/"/g, "'"); return /^[\p{L}\p{N}_-]+$/u.test(s) ? s : '"' + s + '"'; }

function writeEr(m) {
  var out = [];
  m.lines.forEach(function (l) {
    if (l.t === "header" || l.t === "raw") { out.push(l.text); return; }
    if (l.t === "rel") {
      var r = m.rels[l.id];
      out.push(l.indent + r.from + " " + LEFT_TOKEN[r.left] + (r.dashed ? ".." : "--") + RIGHT_TOKEN[r.right] + " " + r.to + " : " + labelText(r.label));
      return;
    }
    var e = m.ents[l.id];
    out.push(l.indent + l.id + " {");
    e.attrs.forEach(function (a) {
      out.push(l.inner + a.type + " " + a.name + (a.key ? " " + a.key.split(",").join(", ") : "") + (a.comment != null ? ' "' + a.comment + '"' : ""));
    });
    out.push(l.indent + "}");
  });
  return out.join("\n");
}

/** Relationship ids in the order Mermaid draws them (the order of their lines). */
function relOrder(m) { return m.lines.filter(function (l) { return l.t === "rel"; }).map(function (l) { return l.id; }); }

/** Raw lines that look like relationships: when there are any, drawn lines can't be matched by position. */
function unreadRels(m) {
  return m.lines.filter(function (l, i) { return l.t === "raw" && i > m.header && /(\|\||\|o|\}\||\}o)(--|\.\.)|\b(to|optionally to)\b/.test(l.text); }).length;
}

/** Lines only the code editor can change (blank lines and comments don't count). */
function codeOnlyLines(m) {
  return m.lines.filter(function (l, i) { return l.t === "raw" && i > m.header && l.text.trim() && !/^%%/.test(l.text.trim()); }).length;
}

/** The entity behind an SVG group id ("entity-NAME-<uuid>"), or null. */
function entityFromSvgId(m, svgId) {
  var x = /^entity-(.+)-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.exec(String(svgId || ""));
  return x && m.ents[x[1]] ? x[1] : null;
}

// ---------- edits ----------

/** A valid, unused entity name from what the user typed, or null. */
function entityName(m, typed, except) {
  var s = String(typed || "").trim().replace(/\s+/g, "_").replace(/[^\p{L}\p{N}_-]/gu, "").replace(/^-+|-+$/g, "");
  if (!s || (s !== except && m.ents[s])) return null;
  return s;
}
function cleanType(s) { return String(s || "").trim().replace(/\s+/g, "_").replace(/[^\p{L}\p{N}_()[\],.*-]/gu, "") || "string"; }
function cleanName(s) { return String(s || "").trim().replace(/\s+/g, "_").replace(/[^\p{L}\p{N}_*-]/gu, "") || "field"; }
function cleanKey(s) { return KEYS.indexOf(s) >= 0 ? s : ""; }

function stmtIndent(m) {
  for (var i = 0; i < m.lines.length; i++) if (m.lines[i].t === "rel" || m.lines[i].t === "ent") return m.lines[i].indent;
  return "  ";
}

// New blocks and relationships go after the last understood statement, before trailing raw lines.
function insertAt(m) {
  var at = m.lines.length;
  for (var i = m.lines.length - 1; i >= 0; i--) if (m.lines[i].t !== "raw" || i === m.header) { at = i + 1; break; }
  return at;
}

function ensureBlock(m, id) {
  var e = m.ents[id];
  if (e.block) return;
  e.block = true;
  var ind = stmtIndent(m);
  m.lines.splice(insertAt(m), 0, { t: "ent", id: id, indent: ind, inner: ind + "  " });
}

function addEntity(m, base) {
  var name = entityName(m, base) || "ENTITY", id = name, n = 2;
  while (m.ents[id]) id = name + n++;
  m.ents[id] = { attrs: [{ type: "int", name: "id", key: "PK", comment: null }], block: false };
  m.order.push(id);
  ensureBlock(m, id);
  return id;
}

/** Renames an entity everywhere the model knows it; returns the new id, or null when the name is invalid or taken. */
function renameEntity(m, id, typed) {
  var to = entityName(m, typed, id);
  if (!m.ents[id] || !to) return null;
  if (to === id) return id;
  m.ents[to] = m.ents[id]; delete m.ents[id];
  m.order = m.order.map(function (x) { return x === id ? to : x; });
  Object.keys(m.rels).forEach(function (k) { var r = m.rels[k]; if (r.from === id) r.from = to; if (r.to === id) r.to = to; });
  m.lines.forEach(function (l) { if (l.t === "ent" && l.id === id) l.id = to; });
  return to;
}

function removeEntity(m, id) {
  if (!m.ents[id]) return;
  delete m.ents[id];
  m.order = m.order.filter(function (x) { return x !== id; });
  Object.keys(m.rels).forEach(function (k) { var r = m.rels[k]; if (r.from === id || r.to === id) delete m.rels[k]; });
  m.lines = m.lines.filter(function (l) { return !(l.t === "ent" && l.id === id) && !(l.t === "rel" && !m.rels[l.id]); });
}

/** Whether the entity's attributes can be edited visually (its block isn't kept as text). */
function attrsEditable(m, id) { return !!m.ents[id] && !m.locked[id]; }

function addAttr(m, id, a) {
  if (!attrsEditable(m, id)) return -1;
  ensureBlock(m, id);
  m.ents[id].attrs.push({ type: cleanType(a.type), name: cleanName(a.name), key: cleanKey(a.key), comment: null });
  return m.ents[id].attrs.length - 1;
}

function updateAttr(m, id, i, ch) {
  var a = attrsEditable(m, id) && m.ents[id].attrs[i];
  if (!a) return;
  if (ch.type != null) a.type = cleanType(ch.type);
  if (ch.name != null) a.name = cleanName(ch.name);
  if (ch.key != null) a.key = cleanKey(ch.key);
}

function removeAttr(m, id, i) { if (attrsEditable(m, id)) m.ents[id].attrs.splice(i, 1); }

function addRel(m, from, to, label) {
  if (!m.ents[from] || !m.ents[to]) return null;
  var id = ++m.seq;
  m.rels[id] = { from: from, to: to, left: "one", right: "zeroMany", dashed: false, label: String(label || "") };
  m.lines.splice(insertAt(m), 0, { t: "rel", id: id, indent: stmtIndent(m) });
  return id;
}

function updateRel(m, id, ch) {
  var r = m.rels[id];
  if (!r) return;
  if (ch.from && m.ents[ch.from]) r.from = ch.from;
  if (ch.to && m.ents[ch.to]) r.to = ch.to;
  if (ch.left && CARDS.indexOf(ch.left) >= 0) r.left = ch.left;
  if (ch.right && CARDS.indexOf(ch.right) >= 0) r.right = ch.right;
  if (ch.dashed != null) r.dashed = !!ch.dashed;
  if (ch.label != null) r.label = String(ch.label);
}

function removeRel(m, id) {
  delete m.rels[id];
  m.lines = m.lines.filter(function (l) { return !(l.t === "rel" && l.id === id); });
}

export {
  CARDS, KEYS, addAttr, attrsEditable, addEntity, addRel, codeOnlyLines, entityFromSvgId, parseEr, relOrder, removeAttr, removeEntity, removeRel,
  renameEntity, unreadRels, updateAttr, updateRel, writeEr,
};
