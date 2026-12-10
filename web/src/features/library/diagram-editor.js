/* Visual editing for Mermaid diagrams (#102): flowcharts, sequence, ER and class diagrams.
 *
 * Visual mode is the drawn diagram made clickable: select a box, arrow, participant or message and
 * edit it in the panel above. Mermaid keeps doing the layout. Every edit goes through a pure model
 * (core/flowchart.js, core/sequence.js, core/er.js, core/classdiagram.js) and is saved as code, which stays the source of truth;
 * lines a model doesn't understand are kept as they are. Each diagram type is one entry of KINDS. */
import * as C from "../../core/classdiagram.js";
import * as E from "../../core/er.js";
import * as F from "../../core/flowchart.js";
import { T } from "../../core/i18n.js";
import * as Q from "../../core/sequence.js";
import { Store } from "../../core/store.js";
import { U } from "../../core/util.js";
import { $, $$, LS } from "../../shared/ui/dom.js";
import { ICONS } from "../../shared/ui/icons.js";
import { renderMermaid } from "./diagrams.js";

const esc = U.esc;
const icon = ICONS.icon;

// The open diagram and what is selected in it, e.g. { node: "A" }, { edge: 3 }, { part: "U" }, { msg: 2 }.
var DG = { id: null, sel: null };

function visualPicked() { return LS.getItem("es.dgmode") === "visual"; }

// ---------- small HTML helpers for the panel ----------

// A labelled button, or an icon-only one when [label] is empty (then [tip] names it).
function btn(action, label, ico, tip) {
  var name = label ? "" : ' title="' + esc(tip) + '" aria-label="' + esc(tip) + '"';
  return '<button class="btn ghost small' + (label ? "" : " icon-only") + '" data-action="' + action + '"' + name + ">" +
    (ico ? icon(ico) : "") + (label ? esc(label) : "") + "</button>";
}
function sel(id, label, options, cur, first) {
  return '<select id="' + id + '" class="small-sel" aria-label="' + esc(label) + '">' + (first ? '<option value="">' + esc(first) + "</option>" : "") +
    options.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === cur ? " selected" : "") + ">" + esc(o[1]) + "</option>"; }).join("") + "</select>";
}
function input(value, label) {
  return '<input id="dgLabel" class="dg-in" value="' + esc(value) + '" aria-label="' + esc(label) + '" placeholder="' + esc(label) + '">';
}
function row(inner, group) { return '<div class="dg-row' + (group ? ' dg-sel" role="group" aria-label="' + esc(group) : "") + '">' + inner + "</div>"; }
function hint(text) { return row('<span class="small muted">' + esc(text) + "</span>"); }
function rawNote(n) { return n ? '<span class="small muted dg-raw">' + esc(T("dg_code_only").replace("{n}", n)) + "</span>" : ""; }

// Makes a drawn element selectable by click and keyboard.
function clickable(el, key, value, label) {
  el.setAttribute("data-dg-" + key, value); el.setAttribute("tabindex", "0"); el.setAttribute("role", "button");
  el.setAttribute("aria-label", label);
}
// A wide invisible copy of a thin line, so it is easy to hit.
function hitArea(line, key, value) {
  var hit = line.cloneNode(false);
  ["id", "marker-end", "marker-start", "style"].forEach(function (a) { hit.removeAttribute(a); });
  hit.setAttribute("class", "dg-hit"); hit.setAttribute("data-dg-" + key, value);
  line.setAttribute("data-dg-line", key + ":" + value);
  line.parentNode.appendChild(hit);
}

// ---------- flowcharts ----------

var FLOW = {
  parse: F.parseFlowchart,
  write: F.writeFlowchart,
  selected: function (m, s) {
    if (s.node) return m.nodes[s.node] ? s : null;
    return m.edges.some(function (e) { return e.id === s.edge; }) ? s : null;
  },
  decorate: function (svg, m) {
    $$("g.node", svg).forEach(function (g) {
      var id = F.nodeFromSvgId(m, g.id);
      if (id) clickable(g, "node", id, m.nodes[id].label);
    });
    var paths = $$("g.edgePaths > path", svg), labels = $$("g.edgeLabels > g.edgeLabel", svg);
    F.mapEdgeIds(m, paths.map(function (p) { return p.id; })).forEach(function (eid, i) {
      if (eid == null) return;
      hitArea(paths[i], "edge", eid);
      if (labels[i]) labels[i].setAttribute("data-dg-edge", eid);
    });
  },
  panel: function (m, s) {
    var html = row(btn("dg-add", T("dg_add"), "plus") +
      sel("dgDir", T("dg_dir"), [["TD", T("dg_dir_td")], ["LR", T("dg_dir_lr")]], m.dir === "TB" ? "TD" : m.dir) + rawNote(F.codeOnlyLines(m)));
    if (s && s.node) {
      var n = m.nodes[s.node], others = m.order.filter(function (x) { return x !== s.node && m.nodes[x]; });
      var shapes = F.EDITABLE_SHAPES.indexOf(n.shape) >= 0 ? F.EDITABLE_SHAPES : F.EDITABLE_SHAPES.concat([n.shape]);
      return html + row(input(n.label, T("dg_text")) +
        sel("dgShape", T("dg_shape"), shapes.map(function (x) { return [x, T("dg_shape_" + x) || x]; }), n.shape) +
        btn("dg-next", T("dg_next"), "plus") +
        (others.length ? sel("dgConnect", T("dg_connect"), others.map(function (x) { return [x, "→ " + m.nodes[x].label]; }), "", T("dg_connect")) : "") +
        btn("dg-del", "", "trash", T("delete")), T("dg_box"));
    }
    if (s && s.edge) {
      var e = m.edges.filter(function (x) { return x.id === s.edge; })[0], name = function (id) { return m.nodes[id] ? m.nodes[id].label : id; };
      return html + row('<span class="small muted">' + esc(name(e.from)) + " → " + esc(name(e.to)) + "</span>" +
        input(e.label, T("dg_arrow_text")) + btn("dg-del", "", "trash", T("delete")), T("dg_arrow"));
    }
    return html + hint(T("dg_hint"));
  },
  actions: {
    "dg-add": function (m) { return { node: F.addNode(m, T("dg_new_box"), "rect") }; },
    "dg-next": function (m, s) { if (!s || !s.node) return; var id = F.addNode(m, T("dg_new_box"), "rect"); F.addEdge(m, s.node, id, ""); return { node: id }; },
    "dg-del": function (m, s) { if (s.node) F.removeNode(m, s.node); else F.removeEdge(m, s.edge); return null; },
  },
  change: function (m, s, id, v) {
    if (id === "dgDir") F.setDirection(m, v);
    else if (id === "dgLabel" && s) { if (s.node) F.updateNode(m, s.node, { label: v }); else F.updateEdge(m, s.edge, { label: v }); }
    else if (id === "dgShape" && s && s.node) F.updateNode(m, s.node, { shape: v });
    else if (id === "dgConnect" && s && s.node && v) F.addEdge(m, s.node, v, "");
  },
};

// ---------- sequence diagrams ----------

var ARROW_NAMES = { "->>": "dg_arrow_call", "-->>": "dg_arrow_reply", "-)": "dg_arrow_async", "-x": "dg_arrow_lost" };

var SEQ = {
  parse: Q.parseSequence,
  write: Q.writeSequence,
  selected: function (m, s) { return (s.part && m.parts[s.part]) || (s.msg && m.msgs[s.msg]) ? s : null; },
  decorate: function (svg, m) {
    // Participant boxes carry their id in "name" (top and bottom copies); stick figures too.
    $$("rect.actor[name], g.actor-man[name]", svg).forEach(function (el) {
      var id = el.getAttribute("name"), g = el.tagName.toLowerCase() === "rect" ? el.parentNode : el;
      if (m.parts[id]) clickable(g, "part", id, m.parts[id].label);
    });
    // Messages are drawn in code order; match them only when nothing can throw the count off.
    var order = Q.messageOrder(m), texts = $$(".messageText", svg), lines = $$('[class^="messageLine"]', svg);
    if (Q.unreadMessages(m) || texts.length !== order.length) return;
    order.forEach(function (id, i) {
      clickable(texts[i], "msg", id, m.msgs[id].text || T("dg_msg"));
      if (lines.length === order.length) hitArea(lines[i], "msg", id);
    });
  },
  panel: function (m, s) {
    var names = m.order.map(function (x) { return [x, m.parts[x].label]; }), locked = Q.unreadMessages(m);
    var html = row(btn("dg-add-part", T("dg_add_part"), "plus") + (m.order.length ? btn("dg-add-msg", T("dg_add_msg"), "plus") : "") +
      rawNote(Q.codeOnlyLines(m))) + (locked ? hint(T("dg_msgs_locked")) : "");
    if (s && s.part) {
      var p = m.parts[s.part];
      return html + row(input(p.label, T("dg_text")) +
        sel("dgKind", T("dg_kind"), Q.KINDS.map(function (k) { return [k, T("dg_kind_" + k)]; }), p.kind) +
        sel("dgMsgTo", T("dg_msg_to"), names, "", T("dg_msg_to")) +
        btn("dg-del", "", "trash", T("delete")), T("dg_part"));
    }
    if (s && s.msg) {
      var g = m.msgs[s.msg], arrows = Q.EDITABLE_ARROWS.indexOf(g.arrow) >= 0 ? Q.EDITABLE_ARROWS : Q.EDITABLE_ARROWS.concat([g.arrow]);
      return html + row(sel("dgFrom", T("dg_from"), names, g.from) +
        sel("dgArrow", T("dg_arrow_kind"), arrows.map(function (a) { return [a, ARROW_NAMES[a] ? T(ARROW_NAMES[a]) : a]; }), g.arrow) +
        sel("dgTo", T("dg_to"), names, g.to) + input(g.text, T("dg_text")) +
        btn("dg-up", "", "up", T("dg_up")) + btn("dg-down", "", "down", T("dg_down")) + btn("dg-del", "", "trash", T("delete")), T("dg_msg"));
    }
    return html + hint(T("dg_seq_hint"));
  },
  actions: {
    "dg-add-part": function (m) { return { part: Q.addParticipant(m, T("dg_new_part"), "participant") }; },
    "dg-add-msg": function (m, s) {
      var from = (s && s.part) || (s && s.msg && m.msgs[s.msg].from) || m.order[0];
      var to = m.order.filter(function (x) { return x !== from; })[0] || from;
      return { msg: Q.addMessage(m, from, to, T("dg_new_msg"), "->>") };
    },
    "dg-up": function (m, s) { if (s && s.msg) Q.moveMessage(m, s.msg, -1); },
    "dg-down": function (m, s) { if (s && s.msg) Q.moveMessage(m, s.msg, 1); },
    "dg-del": function (m, s) { if (s.part) Q.removeParticipant(m, s.part); else Q.removeMessage(m, s.msg); return null; },
  },
  change: function (m, s, id, v) {
    if (!s) return;
    if (id === "dgLabel") { if (s.part) Q.updateParticipant(m, s.part, { label: v }); else Q.updateMessage(m, s.msg, { text: v }); }
    else if (id === "dgKind" && s.part) Q.updateParticipant(m, s.part, { kind: v });
    else if (id === "dgMsgTo" && s.part && v) return { msg: Q.addMessage(m, s.part, v, T("dg_new_msg"), "->>") };
    else if (s.msg && (id === "dgFrom" || id === "dgTo" || id === "dgArrow")) {
      var ch = {}; ch[{ dgFrom: "from", dgTo: "to", dgArrow: "arrow" }[id]] = v; Q.updateMessage(m, s.msg, ch);
    }
  },
};

// ---------- ER diagrams ----------

// One editable attribute row: type, name, key, delete.
function attrRow(a, i) {
  var f = function (name, v, label) {
    return '<input class="dg-in dg-small" data-dg-f="' + name + '" data-dg-i="' + i + '" value="' + esc(v) + '" aria-label="' + esc(label) + '" placeholder="' + esc(label) + '">';
  };
  var keys = E.KEYS.concat(E.KEYS.indexOf(a.key) < 0 ? [a.key] : []);
  return '<div class="dg-attr">' + f("atype", a.type, T("dg_attr_type")) + f("aname", a.name, T("dg_attr_name")) +
    '<select class="small-sel" data-dg-f="akey" data-dg-i="' + i + '" aria-label="' + esc(T("dg_attr_key")) + '">' +
    keys.map(function (k) { return '<option value="' + esc(k) + '"' + (k === a.key ? " selected" : "") + ">" + esc(k || "—") + "</option>"; }).join("") +
    '</select><button class="btn ghost small icon-only" data-action="dg-attr-del" data-i="' + i + '" title="' + esc(T("delete")) + '" aria-label="' + esc(T("delete")) + '">' + icon("trash") + "</button></div>";
}

var ER = {
  parse: E.parseEr,
  write: E.writeEr,
  selected: function (m, s) { return (s.ent && m.ents[s.ent]) || (s.rel && m.rels[s.rel]) ? s : null; },
  decorate: function (svg, m) {
    $$('g[id^="entity-"]', svg).forEach(function (g) {
      var id = E.entityFromSvgId(m, g.id);
      if (id) clickable(g, "ent", id, id);
    });
    // Relationships are drawn in code order; match them only when nothing can throw the count off.
    var order = E.relOrder(m), lines = $$("path.relationshipLine", svg), labels = $$(".relationshipLabel", svg);
    if (E.unreadRels(m) || lines.length !== order.length) return;
    order.forEach(function (id, i) {
      hitArea(lines[i], "rel", id);
      if (labels.length === order.length) clickable(labels[i], "rel", id, m.rels[id].label || T("dg_rel"));
    });
    // The wide hit areas are drawn after the labels; lift each label (and its box) back on top.
    var boxes = $$(".relationshipLabelBox", svg);
    labels.forEach(function (l, i) {
      if (boxes[i] && boxes[i].parentNode === l.parentNode) l.parentNode.appendChild(boxes[i]);
      l.parentNode.appendChild(l);
    });
  },
  panel: function (m, s) {
    var names = m.order.map(function (x) { return [x, x]; });
    var cards = E.CARDS.map(function (c) { return [c, T("dg_card_" + c)]; });
    var html = row(btn("dg-add-ent", T("dg_add_ent"), "plus") + (m.order.length ? btn("dg-add-rel", T("dg_add_rel"), "plus") : "") +
      rawNote(E.codeOnlyLines(m))) + (E.unreadRels(m) ? hint(T("dg_rels_locked")) : "");
    if (s && s.ent) {
      var e = m.ents[s.ent];
      html += row(input(s.ent, T("dg_ent_name")) + sel("dgRelTo", T("dg_rel_to"), m.order.map(function (x) { return [x, "→ " + x]; }), "", T("dg_rel_to")) +
        btn("dg-del", "", "trash", T("delete")), T("dg_ent"));
      if (!E.attrsEditable(m, s.ent)) return html + hint(T("dg_attrs_locked"));
      return html + '<div class="dg-attrs" role="group" aria-label="' + esc(T("dg_attrs")) + '">' + e.attrs.map(attrRow).join("") + "</div>" +
        row(btn("dg-attr-add", T("dg_attr_add"), "plus"));
    }
    if (s && s.rel) {
      var r = m.rels[s.rel];
      return html + row(sel("dgFrom", T("dg_from"), names, r.from) + sel("dgLeft", T("dg_card_from"), cards, r.left) +
        sel("dgLine", T("dg_line"), [["solid", T("dg_line_solid")], ["dashed", T("dg_line_dashed")]], r.dashed ? "dashed" : "solid") +
        sel("dgRight", T("dg_card_to"), cards, r.right) + sel("dgTo", T("dg_to"), names, r.to) +
        input(r.label, T("dg_rel_label")) + btn("dg-del", "", "trash", T("delete")), T("dg_rel"));
    }
    return html + hint(T("dg_er_hint"));
  },
  actions: {
    "dg-add-ent": function (m) { return { ent: E.addEntity(m, T("dg_new_ent")) }; },
    "dg-add-rel": function (m, s) {
      var from = (s && s.ent) || (s && s.rel && m.rels[s.rel].from) || m.order[0];
      var to = m.order.filter(function (x) { return x !== from; })[0] || from;
      return { rel: E.addRel(m, from, to, T("dg_new_rel")) };
    },
    "dg-attr-add": function (m, s) { if (s && s.ent) E.addAttr(m, s.ent, { type: "string", name: T("dg_new_attr") }); },
    "dg-attr-del": function (m, s, i) { if (s && s.ent) E.removeAttr(m, s.ent, +i); },
    "dg-del": function (m, s) { if (s.ent) E.removeEntity(m, s.ent); else E.removeRel(m, s.rel); return null; },
  },
  change: function (m, s, id, v, i) {
    if (!s) return;
    if (s.ent) {
      // An invalid or taken name leaves the entity as it was; the panel shows the old name again.
      if (id === "dgLabel") { var to = E.renameEntity(m, s.ent, v); return to ? { ent: to } : undefined; }
      if (id === "dgRelTo" && v) return { rel: E.addRel(m, s.ent, v, T("dg_new_rel")) };
      var field = { atype: "type", aname: "name", akey: "key" }[id];
      if (field) { var ch = {}; ch[field] = v; E.updateAttr(m, s.ent, +i, ch); }
      return;
    }
    var map = { dgFrom: "from", dgTo: "to", dgLeft: "left", dgRight: "right", dgLabel: "label" }, c = {};
    if (id === "dgLine") c.dashed = v === "dashed"; else if (map[id]) c[map[id]] = v; else return;
    E.updateRel(m, s.rel, c);
  },
};

// ---------- class diagrams ----------
// Selections reuse the ER keys: { ent: class name } and { rel: relation id }.

function memberRow(text, i) {
  return '<div class="dg-attr dg-member"><input class="dg-in dg-small" data-dg-f="member" data-dg-i="' + i + '" value="' + esc(text) +
    '" aria-label="' + esc(T("dg_member")) + '" placeholder="' + esc(T("dg_member_ph")) + '">' +
    '<button class="btn ghost small icon-only" data-action="dg-mem-del" data-i="' + i + '" title="' + esc(T("delete")) + '" aria-label="' + esc(T("delete")) + '">' + icon("trash") + "</button></div>";
}
function cardInput(name, value, label) {
  return '<input class="dg-in dg-card" data-dg-f="' + name + '" value="' + esc(value) + '" aria-label="' + esc(label) + '" placeholder="' + esc(label) + '">';
}

// Reversed arrows ("--|>") are the same kind of relation drawn the other way.
var KIND_KEY = { "<|--": "inherit", "--|>": "inherit", "*--": "compose", "--*": "compose", "o--": "aggregate", "--o": "aggregate",
  "-->": "assoc", "<--": "assoc", "--": "link", "..>": "depend", "<..": "depend", "..|>": "realize", "<|..": "realize", "..": "dashed" };

var CLASS = {
  parse: C.parseClass,
  write: C.writeClass,
  selected: function (m, s) { return (s.ent && m.cls[s.ent]) || (s.rel && m.rels[s.rel]) ? s : null; },
  decorate: function (svg, m) {
    $$("g.node", svg).forEach(function (g) {
      var id = C.classFromSvgId(m, g.id);
      if (id) clickable(g, "ent", id, id);
    });
    // Relations are drawn in code order; match them only when nothing can throw the count off.
    var order = C.relOrder(m), lines = $$("path.relation", svg), labels = $$("g.edgeLabels > g.edgeLabel", svg);
    if (C.unreadRels(m) || lines.length !== order.length) return;
    order.forEach(function (id, i) {
      hitArea(lines[i], "rel", id);
      if (labels.length === order.length && m.rels[id].label) clickable(labels[i], "rel", id, m.rels[id].label);
    });
  },
  panel: function (m, s) {
    var names = m.order.map(function (x) { return [x, x]; });
    var kinds = C.KINDS.concat(s && s.rel && C.KINDS.indexOf(m.rels[s.rel].arrow) < 0 ? [m.rels[s.rel].arrow] : [])
      .map(function (a) { return [a, T("dg_ck_" + (KIND_KEY[a] || "link")) + "  " + a]; });
    var html = row(btn("dg-add-cls", T("dg_add_cls"), "plus") + (m.order.length ? btn("dg-add-crel", T("dg_add_rel"), "plus") : "") +
      rawNote(C.codeOnlyLines(m))) + (C.unreadRels(m) ? hint(T("dg_rels_locked")) : "");
    if (s && s.ent) {
      var relate = sel("dgRelTo", T("dg_rel_to"), m.order.map(function (x) { return [x, "→ " + x]; }), "", T("dg_rel_to"));
      if (!C.membersEditable(m, s.ent)) return html + row('<strong class="small">' + esc(s.ent) + "</strong>" + relate, T("dg_cls")) + hint(T("dg_members_locked"));
      return html + row(input(s.ent, T("dg_cls_name")) + relate + btn("dg-del", "", "trash", T("delete")), T("dg_cls")) +
        '<div class="dg-attrs" role="group" aria-label="' + esc(T("dg_members")) + '">' + m.cls[s.ent].members.map(memberRow).join("") + "</div>" +
        row(btn("dg-mem-add", T("dg_member_add"), "plus") + '<span class="small muted">' + esc(T("dg_member_tip")) + "</span>");
    }
    if (s && s.rel) {
      var r = m.rels[s.rel];
      return html + row(sel("dgFrom", T("dg_from"), names, r.from) + cardInput("fcard", r.fromCard, T("dg_card_from")) +
        sel("dgArrow", T("dg_arrow_kind"), kinds, r.arrow) + cardInput("tcard", r.toCard, T("dg_card_to")) + sel("dgTo", T("dg_to"), names, r.to) +
        input(r.label, T("dg_rel_label")) + btn("dg-del", "", "trash", T("delete")), T("dg_rel"));
    }
    return html + hint(T("dg_cls_hint"));
  },
  actions: {
    "dg-add-cls": function (m) { return { ent: C.addClass(m, T("dg_new_cls")) }; },
    "dg-add-crel": function (m, s) {
      var from = (s && s.ent) || (s && s.rel && m.rels[s.rel].from) || m.order[0];
      var to = m.order.filter(function (x) { return x !== from; })[0] || from;
      return { rel: C.addRel(m, from, to, "-->") };
    },
    "dg-mem-add": function (m, s) { if (s && s.ent) C.addMember(m, s.ent, T("dg_new_member")); },
    "dg-mem-del": function (m, s, i) { if (s && s.ent) C.removeMember(m, s.ent, +i); },
    "dg-del": function (m, s) { if (s.ent) C.removeClass(m, s.ent); else C.removeRel(m, s.rel); return null; },
  },
  change: function (m, s, id, v, i) {
    if (!s) return;
    if (s.ent) {
      // An invalid or taken name leaves the class as it was; the panel shows the old name again.
      if (id === "dgLabel") { var to = C.renameClass(m, s.ent, v); return to ? { ent: to } : undefined; }
      if (id === "dgRelTo" && v) return { rel: C.addRel(m, s.ent, v, "-->") };
      // Rows stay in place while typing, so an emptied field keeps its member; the trash button removes it.
      if (id === "member" && String(v).trim()) C.updateMember(m, s.ent, +i, v);
      return;
    }
    var map = { dgFrom: "from", dgTo: "to", dgArrow: "arrow", dgLabel: "label", fcard: "fromCard", tcard: "toCard" }, c = {};
    if (!map[id]) return;
    c[map[id]] = v;
    C.updateRel(m, s.rel, c);
  },
};

var KINDS = [FLOW, SEQ, ER, CLASS];

/** The editor and model for [code], or null when no visual editor understands it. */
function editorFor(code) {
  for (var i = 0; i < KINDS.length; i++) { var m = KINDS[i].parse(code); if (m) return { ed: KINDS[i], m: m }; }
  return null;
}

// ---------- shared plumbing ----------

/** The Code / Visual switch for the diagram toolbar; Visual only where an editor exists. */
function diagramModeSwitch(code) {
  var can = !!editorFor(code), vis = can && visualPicked();
  return '<div class="seg mini dg-seg" role="group">' +
    // The labels hide when the editor is narrow; aria-label keeps the name for screen readers.
    '<button class="' + (vis ? "" : "on") + '" data-action="dg-mode" data-m="code" aria-pressed="' + !vis + '" aria-label="' + esc(T("dg_code")) + '" title="' + esc(T("dg_code")) + '">' +
    icon("code") + '<span class="dg-t">' + T("dg_code") + "</span></button>" +
    '<button class="' + (vis ? "on" : "") + '" data-action="dg-mode" data-m="visual" aria-pressed="' + vis + '" aria-label="' + esc(T("dg_visual")) + '"' +
    ' title="' + esc(can ? T("dg_visual") : T("dg_only_flow")) + '"' + (can ? "" : " disabled") + ">" + icon("workflow") + '<span class="dg-t">' + T("dg_visual") + "</span></button></div>";
}

/** Draws the open diagram; in Visual mode, makes it clickable and fills the panel. */
function drawDiagram(keepPanel) {
  var dv = $("#diagView"), dc = $("#diagCode"), box = dv && dv.closest(".dged");
  if (!dv || !dc || !box) return;
  var id = box.getAttribute("data-id");
  if (DG.id !== id) { DG.id = id; DG.sel = null; }
  var cur = editorFor(dc.value), visual = !!cur && visualPicked();
  box.classList.toggle("visual", visual);
  $$(".dg-seg button", box).forEach(function (b) {
    var on = (b.getAttribute("data-m") === "visual") === visual;
    b.classList.toggle("on", on); b.setAttribute("aria-pressed", on);
    if (b.getAttribute("data-m") === "visual") { b.disabled = !cur; b.title = cur ? T("dg_visual") : T("dg_only_flow"); }
  });
  if (!visual || (DG.sel && !cur.ed.selected(cur.m, DG.sel))) DG.sel = null;
  if (!keepPanel) panel(cur, visual);
  renderMermaid(dv, dc.value).then(function (drawn) {
    var svg = dv.querySelector("svg");
    if (drawn && visual && svg) { cur.ed.decorate(svg, cur.m); mark(); }
  });
}

function panel(cur, visual) {
  var p = $("#dgPanel");
  if (p) p.innerHTML = visual ? cur.ed.panel(cur.m, DG.sel) : "";
}

// Highlights the selection on the drawing.
function mark() {
  $$("#diagView .dg-on").forEach(function (x) { x.classList.remove("dg-on"); });
  var s = DG.sel;
  if (!s) return;
  var k = Object.keys(s)[0], v = String(s[k]).replace(/["\\]/g, "\\$&");
  $$('#diagView [data-dg-' + k + '="' + v + '"]:not(.dg-hit), #diagView [data-dg-line="' + k + ":" + v + '"]').forEach(function (x) { x.classList.add("dg-on"); });
}

// Runs one edit on a fresh parse of the code, saves the new code and redraws.
// [keepPanel]: the edit changed a value in place, so the panel (and the field being typed in) stays.
function apply(edit, keepPanel) {
  var dc = $("#diagCode"), n = DG.id && Store.get(DG.id), cur = dc && editorFor(dc.value);
  if (!cur || !n) return;
  var next = edit(cur.ed, cur.m);
  if (next !== undefined) DG.sel = next;
  var code = cur.ed.write(cur.m);
  if (code !== dc.value) {
    dc.value = code;
    Store.put("diagram", Object.assign({}, n.data, { code: code }), n.id);
    var sv = $("#noteSaved"); if (sv) sv.textContent = T("saved");
  }
  drawDiagram(keepPanel);
}

function select(s) {
  DG.sel = s;
  mark();
  var dc = $("#diagCode"), cur = dc && editorFor(dc.value);
  if (cur) panel(cur, true);
  if (s) focusLabel();
}

function focusLabel() { var f = $("#dgLabel"); if (f) { f.focus(); f.select(); } }

function run(name) {
  return function (el) {
    var s = DG.sel, i = el && el.getAttribute && el.getAttribute("data-i");
    apply(function (ed, m) { var a = ed.actions[name]; return a ? a(m, s, i) : undefined; });
    if (name === "dg-attr-add" || name === "dg-mem-add") {
      var last = $$('#dgPanel [data-dg-f="aname"], #dgPanel [data-dg-f="member"]').pop();
      if (last) { last.focus(); last.select(); }
    }
    else if (/^dg-(add|next)/.test(name)) focusLabel();
  };
}

const diagramActions = {
  "dg-mode": function (el) {
    LS.setItem("es.dgmode", el.getAttribute("data-m") === "visual" ? "visual" : "code");
    drawDiagram();
  },
};
["dg-add", "dg-next", "dg-del", "dg-add-part", "dg-add-msg", "dg-up", "dg-down", "dg-add-ent", "dg-add-rel", "dg-attr-add", "dg-attr-del", "dg-add-cls", "dg-add-crel", "dg-mem-add", "dg-mem-del"].forEach(function (a) { diagramActions[a] = run(a); });

var FIELDS = ["dgDir", "dgLabel", "dgShape", "dgConnect", "dgKind", "dgMsgTo", "dgFrom", "dgTo", "dgArrow", "dgRelTo", "dgLeft", "dgRight", "dgLine"];

// Field edits apply when they are committed (change), not on every key, so the drawing doesn't flicker.
function bindDiagramEvents() {
  document.addEventListener("change", function (e) {
    var t = e.target, s = DG.sel, f = t.getAttribute && t.getAttribute("data-dg-f");
    if (!t.closest || !t.closest("#dgPanel") || (FIELDS.indexOf(t.id) < 0 && !f)) return;
    // Row fields (data-dg-f, data-dg-i) edit one value in place: the panel stays, so Tab keeps working.
    apply(function (ed, m) { return ed.change(m, s, f || t.id, t.value, t.getAttribute("data-dg-i")); }, !!f);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Enter" && e.target.tagName === "INPUT" && e.target.closest && e.target.closest("#dgPanel")) { e.preventDefault(); e.target.blur(); return; }
    var g = e.target.closest && e.target.closest("#diagView [tabindex]");
    if (g && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); pick(g); }
  });
  document.addEventListener("click", function (e) {
    var dv = e.target.closest && e.target.closest("#diagView");
    if (!dv || !dv.closest(".dged.visual")) return;
    var hit = e.target.closest("[data-dg-node],[data-dg-edge],[data-dg-part],[data-dg-msg],[data-dg-ent],[data-dg-rel]");
    if (hit) pick(hit); else if (DG.sel) select(null);
  });
}

// Selects what a drawn element stands for; ids from the parse are numbers, node and participant ids text.
function pick(el) {
  if (el.hasAttribute("data-dg-node")) select({ node: el.getAttribute("data-dg-node") });
  else if (el.hasAttribute("data-dg-edge")) select({ edge: +el.getAttribute("data-dg-edge") });
  else if (el.hasAttribute("data-dg-part")) select({ part: el.getAttribute("data-dg-part") });
  else if (el.hasAttribute("data-dg-msg")) select({ msg: +el.getAttribute("data-dg-msg") });
  else if (el.hasAttribute("data-dg-ent")) select({ ent: el.getAttribute("data-dg-ent") });
  else if (el.hasAttribute("data-dg-rel")) select({ rel: +el.getAttribute("data-dg-rel") });
}

export { bindDiagramEvents, diagramActions, diagramModeSwitch, drawDiagram };
