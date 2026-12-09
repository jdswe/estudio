/* Handwritten notebooks: pages with paper (lined, grid, dots...), pen, highlighter and eraser,
   undo/redo, and export to PDF. */
import { T } from "../../core/i18n.js";
import { Store } from "../../core/store.js";
import { U } from "../../core/util.js";
import { $, $$, LS, fileName } from "../../shared/ui/dom.js";
import { ICONS } from "../../shared/ui/icons.js";
import { UI } from "../../shared/ui/ui.js";

const confirmed = UI.confirmed;
const esc = U.esc;
const icon = ICONS.icon;
const toast = UI.toast;

// ---- cuadernos a mano (tipo GoodNotes): páginas con papel, lápiz, resaltador y borrador ----
var INK_W = 820, INK_H = 1160, INK_COLORS = ["#18181b", "#2563eb", "#dc2626", "#16a34a", "#9333ea", "#f59e0b"], PAPERS = ["lined", "grid", "dots", "blank"];

var Ink = { id: null, pages: null, tool: "pen", color: LS.getItem("es.inkc") || INK_COLORS[0], size: +(LS.getItem("es.inks") || 2), penSeen: false, hist: [], fut: [], timer: null, cur: null };

function inkSave() {
  clearTimeout(Ink.timer);
  Ink.timer = setTimeout(function () { var n = Store.get(Ink.id); if (n) { Store.patch(Ink.id, { pages: Ink.pages }); var sv = $("#noteSaved"); if (sv) sv.textContent = T("saved"); } }, 700);
}

function inkToolbar(d) {
  var tools = [["pen", "pen"], ["hl", "highlighter"], ["eraser", "eraser"]].map(function (t) { return '<button class="ink-t' + (Ink.tool === t[0] ? " on" : "") + '" data-action="ink-tool" data-t="' + t[0] + '" title="' + T("ink_" + t[0]) + '">' + icon(t[1]) + "</button>"; }).join("");
  var cols = INK_COLORS.map(function (c) { return '<button class="ink-c' + (Ink.color === c ? " on" : "") + '" data-action="ink-color" data-c="' + c + '" style="--c:' + c + '"></button>'; }).join("");
  var sizes = [1, 2, 4].map(function (z) { return '<button class="ink-z' + (Ink.size === z ? " on" : "") + '" data-action="ink-size" data-z="' + z + '"><i style="width:' + (z * 2 + 2) + 'px;height:' + (z * 2 + 2) + 'px"></i></button>'; }).join("");
  var paper = '<label class="btn ghost small sel-ic ink-paper" title="' + T("ink_paper") + '">' + icon("grid") + '<select id="inkPaper">' + PAPERS.map(function (p) { return '<option value="' + p + '"' + ((d.paper || "lined") === p ? " selected" : "") + ">" + T("paper_" + p) + "</option>"; }).join("") + "</select></label>";
  return '<div class="ink-bar"><div class="ink-grp">' + tools + '</div><div class="ink-grp">' + cols + '</div><div class="ink-grp">' + sizes + '</div><div class="ink-grp">' +
    '<button class="ink-t" data-action="ink-undo" title="' + T("undo") + '">' + icon("undo") + '</button><button class="ink-t" data-action="ink-redo" title="' + T("redo") + '">' + icon("redo") + "</button></div>" + paper + "</div>";
}

function inkMount(n) {
  if (Ink.id !== n.id) { Ink.id = n.id; Ink.pages = JSON.parse(JSON.stringify(n.data.pages && n.data.pages.length ? n.data.pages : [{ s: [] }])); Ink.hist = []; Ink.fut = []; }
  var box = $("#inkPages"); if (!box) return;
  var paper = n.data.paper || "lined";
  box.innerHTML = Ink.pages.map(function (p, i) { return '<div class="ink-page paper-' + paper + '" data-p="' + i + '"><canvas></canvas><span class="ink-pn">' + (i + 1) + "</span>" + (Ink.pages.length > 1 ? '<button class="ink-del" data-action="ink-delpage" data-p="' + i + '" title="' + T("ink_delpage") + '">' + icon("trash") + "</button>" : "") + "</div>"; }).join("") +
    '<button class="btn ink-add" data-action="ink-addpage">' + icon("plus") + T("ink_addpage") + "</button>";
  inkLayout();
}

function inkLayout() {
  var box = $("#inkPages"); if (!box) return;
  var w = Math.min(box.clientWidth - 24, INK_W), k = w / INK_W, dpr = Math.min(window.devicePixelRatio || 1, 2);
  $$(".ink-page", box).forEach(function (pg) {
    pg.style.width = w + "px"; pg.style.height = Math.round(INK_H * k) + "px"; pg.style.setProperty("--u", (32 * k) + "px");
    var cv = $("canvas", pg); cv.width = Math.round(w * dpr); cv.height = Math.round(INK_H * k * dpr); cv.style.width = w + "px"; cv.style.height = Math.round(INK_H * k) + "px";
    cv._k = k * dpr; inkDraw(+pg.getAttribute("data-p"));
  });
}

function inkStroke(ctx, st, k) {
  var p = st.p; if (!p || p.length < 3) return;
  ctx.save(); ctx.lineCap = st.t === "hl" ? "butt" : "round"; ctx.lineJoin = "round"; ctx.strokeStyle = st.c;
  if (st.t === "hl") { ctx.globalAlpha = 0.32; ctx.lineWidth = st.w * 7 * k; ctx.beginPath(); ctx.moveTo(p[0] * k, p[1] * k); for (var j = 3; j < p.length; j += 3) ctx.lineTo(p[j] * k, p[j + 1] * k); ctx.stroke(); ctx.restore(); return; }
  if (p.length === 3) { ctx.fillStyle = st.c; ctx.beginPath(); ctx.arc(p[0] * k, p[1] * k, st.w * 0.9 * k, 0, 7); ctx.fill(); ctx.restore(); return; }
  for (var i = 3; i < p.length; i += 3) {
    var pr = (p[i + 2] || 5) / 10; ctx.lineWidth = st.w * (0.55 + pr * 0.9) * k;
    var mx0 = i >= 6 ? (p[i - 6] + p[i - 3]) / 2 : p[i - 3], my0 = i >= 6 ? (p[i - 5] + p[i - 2]) / 2 : p[i - 2], mx1 = (p[i - 3] + p[i]) / 2, my1 = (p[i - 2] + p[i + 1]) / 2;
    ctx.beginPath(); ctx.moveTo(mx0 * k, my0 * k); ctx.quadraticCurveTo(p[i - 3] * k, p[i - 2] * k, mx1 * k, my1 * k); ctx.stroke();
  }
  ctx.restore();
}

function inkDraw(i, ctx, k) {
  var own = !ctx;
  if (own) { var cv = $('.ink-page[data-p="' + i + '"] canvas'); if (!cv) return; ctx = cv.getContext("2d"); k = cv._k; ctx.clearRect(0, 0, cv.width, cv.height); }
  var ss = (Ink.pages[i] || { s: [] }).s;
  ss.forEach(function (st) { if (st.t === "hl") inkStroke(ctx, st, k); });
  ss.forEach(function (st) { if (st.t !== "hl") inkStroke(ctx, st, k); });
}

function inkPoint(e, cv) { var r = cv.getBoundingClientRect(), k = r.width / INK_W; return [Math.round((e.clientX - r.left) / k), Math.round((e.clientY - r.top) / k), Math.round((e.pressure && e.pointerType === "pen" ? e.pressure : 0.5) * 10)]; }

function segDist(px, py, ax, ay, bx, by) { var dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l)) : 0; return Math.hypot(px - ax - t * dx, py - ay - t * dy); }

function inkErase(pi, pt) {
  var page = Ink.pages[pi], r = 12 + Ink.size * 3, hit = false;
  for (var j = page.s.length - 1; j >= 0; j--) {
    var p = page.s[j].p;
    for (var q = 0; q < p.length; q += 3) if (segDist(pt[0], pt[1], p[q], p[q + 1], q >= 3 ? p[q - 3] : p[q], q >= 3 ? p[q - 2] : p[q + 1]) < r) { Ink.hist.push({ op: "del", p: pi, i: j, st: page.s[j] }); page.s.splice(j, 1); hit = true; break; }
  }
  if (hit) { Ink.fut = []; inkDraw(pi); inkSave(); }
}

function inkEnd(e) {
  var c = Ink.cur; if (!c || c.id !== e.pointerId) return; Ink.cur = null;
  if (c.er) return;
  Ink.pages[c.pi].s.push(c.st); Ink.hist.push({ op: "add", p: c.pi, st: c.st }); Ink.fut = []; inkDraw(c.pi); inkSave();
}

function inkUndo(redo) {
  var from = redo ? Ink.fut : Ink.hist, to = redo ? Ink.hist : Ink.fut, h = from.pop(); if (!h) return;
  var page = Ink.pages[h.p]; if (!page) return;
  var add = (h.op === "add") === !!redo;
  if (add) page.s.splice(h.op === "del" ? Math.min(h.i, page.s.length) : page.s.length, 0, h.st); else { var ix = page.s.indexOf(h.st); if (ix >= 0) page.s.splice(ix, 1); }
  to.push(h); inkDraw(h.p); inkSave();
}

function drawPaper(ctx, paper, k, w, h) {
  ctx.fillStyle = "#fffdf8"; ctx.fillRect(0, 0, w, h); var u = 32 * k;
  ctx.strokeStyle = "rgba(70,110,200,.28)"; ctx.fillStyle = "rgba(70,110,200,.35)"; ctx.lineWidth = Math.max(1, k);
  if (paper === "lined") { for (var y = u * 3; y < h; y += u) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); } ctx.strokeStyle = "rgba(220,60,60,.35)"; ctx.beginPath(); ctx.moveTo(u * 2.5, 0); ctx.lineTo(u * 2.5, h); ctx.stroke(); }
  if (paper === "grid") { for (var gy = u; gy < h; gy += u) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke(); } for (var gx = u; gx < w; gx += u) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke(); } }
  if (paper === "dots") for (var dy = u; dy < h; dy += u) for (var dx = u; dx < w; dx += u) { ctx.beginPath(); ctx.arc(dx, dy, 1.3 * k, 0, 7); ctx.fill(); }
}

function inkExport() {
  var n = Store.get(Ink.id); if (!n) return; var w = window.open("", "_blank"); if (!w) { toast(T("dl_popup")); return; }
  var k = 2, imgs = Ink.pages.map(function (p, i) { var cv = document.createElement("canvas"); cv.width = INK_W * k; cv.height = INK_H * k; var ctx = cv.getContext("2d"); drawPaper(ctx, n.data.paper || "lined", k, cv.width, cv.height); inkDraw(i, ctx, k); return cv.toDataURL("image/jpeg", 0.86); });
  w.document.write("<!DOCTYPE html><html><head><meta charset='utf-8'><title>" + esc(fileName(n.data.title)) + "</title><style>@page{size:A4;margin:0}body{margin:0}img{display:block;width:100%;page-break-after:always}</style></head><body>" + imgs.map(function (u) { return "<img src='" + u + "'>"; }).join("") + "</body></html>");
  w.document.close(); setTimeout(function () { w.focus(); w.print(); }, 500);
}

// Drawing on notebook pages: pen, highlighter, eraser, undo, paper.
function bindNotebookEvents() {
  document.addEventListener("pointerdown", function (e) {
    var cv = e.target.closest && e.target.closest(".ink-page canvas"); if (!cv || !Ink.pages) return;
    if (e.pointerType === "pen" && !Ink.penSeen) { Ink.penSeen = true; document.body.classList.add("ink-pen"); }
    if (Ink.penSeen && e.pointerType === "touch") return; // palm rejection: with a stylus, fingers scroll
    // The eraser end of a pen reports button 5 (buttons bit 32), not the primary button.
    var penErase = e.pointerType === "pen" && (e.button === 5 || (e.buttons & 32) === 32);
    if (e.button > 0 && !penErase) return;
    e.preventDefault(); try { cv.setPointerCapture && cv.setPointerCapture(e.pointerId); } catch (err) { }
    var pi = +cv.parentNode.getAttribute("data-p"), pt = inkPoint(e, cv);
    if (penErase || Ink.tool === "eraser") { Ink.cur = { er: true, pi: pi, cv: cv, id: e.pointerId }; inkErase(pi, pt); return; }
    Ink.cur = { pi: pi, cv: cv, id: e.pointerId, st: { t: Ink.tool, c: Ink.tool === "hl" && Ink.color === INK_COLORS[0] ? "#facc15" : Ink.color, w: Ink.size, p: pt.slice() } };
    inkStroke(cv.getContext("2d"), Ink.cur.st, cv._k);
  }, { passive: false });
  document.addEventListener("pointermove", function (e) {
    var c = Ink.cur; if (!c || c.id !== e.pointerId) return;
    e.preventDefault();
    var evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e]; if (!evs.length) evs = [e];
    evs.forEach(function (ev) {
      var pt = inkPoint(ev, c.cv);
      if (c.er) { inkErase(c.pi, pt); return; }
      var p = c.st.p, n = p.length; if (Math.abs(p[n - 3] - pt[0]) + Math.abs(p[n - 2] - pt[1]) < 2) return;
      p.push(pt[0], pt[1], pt[2]);
      if (c.st.t === "hl") { inkDraw(c.pi); inkStroke(c.cv.getContext("2d"), c.st, c.cv._k); }
      else inkStroke(c.cv.getContext("2d"), { t: c.st.t, c: c.st.c, w: c.st.w, p: p.slice(Math.max(0, p.length - 9)) }, c.cv._k);
    });
  }, { passive: false });
  document.addEventListener("pointerup", inkEnd); document.addEventListener("pointercancel", inkEnd);
  window.addEventListener("resize", function () { if ($("#inkPages")) { clearTimeout(Ink.rz); Ink.rz = setTimeout(inkLayout, 150); } });
  document.addEventListener("keydown", function (e) {
    if (!$("#inkPages") || !(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== "z" || /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
    e.preventDefault(); inkUndo(e.shiftKey);
  });
  document.addEventListener("change", function (e) {
    if (e.target.id !== "inkPaper" || !Ink.id) return;
    Store.patch(Ink.id, { paper: e.target.value }); $$(".ink-page").forEach(function (p) { p.className = "ink-page paper-" + e.target.value; });
  });
}

var inkActions = {
  "ink-tool": function (el, id, e) {
    Ink.tool = el.getAttribute("data-t"); $$(".ink-t[data-t]").forEach(function (b) { b.classList.toggle("on", b === el); }); document.body.classList.toggle("ink-erasing", Ink.tool === "eraser");
  },
  "ink-color": function (el, id, e) {
    Ink.color = el.getAttribute("data-c"); LS.setItem("es.inkc", Ink.color); $$(".ink-c").forEach(function (b) { b.classList.toggle("on", b === el); }); if (Ink.tool === "eraser") $('.ink-t[data-t="pen"]').click();
  },
  "ink-size": function (el, id, e) {
    Ink.size = +el.getAttribute("data-z"); LS.setItem("es.inks", Ink.size); $$(".ink-z").forEach(function (b) { b.classList.toggle("on", b === el); });
  },
  "ink-undo": function (el, id, e) {
    inkUndo(false);
  },
  "ink-redo": function (el, id, e) {
    inkUndo(true);
  },
  "ink-addpage": function (el, id, e) {
    Ink.pages.push({ s: [] }); inkSave(); var n = Store.get(Ink.id); if (n) { inkMount(n); var pg = $$(".ink-page"); pg[pg.length - 1].scrollIntoView({ behavior: "smooth", block: "start" }); }
  },
  "ink-delpage": function (el, id, e) {
    if (!confirmed(el, T("ink_delpage_q"), T("delete"), true)) return; Ink.pages.splice(+el.getAttribute("data-p"), 1); Ink.hist = []; Ink.fut = []; inkSave(); var n2 = Store.get(Ink.id); if (n2) inkMount(n2);
  },
  "ink-pdf": function (el, id, e) {
    inkExport();
  },
};

export { INK_COLORS, INK_H, INK_W, Ink, PAPERS, bindNotebookEvents, drawPaper, inkActions, inkDraw, inkEnd, inkErase, inkExport, inkLayout, inkMount, inkPoint, inkSave, inkStroke, inkToolbar, inkUndo, segDist };
