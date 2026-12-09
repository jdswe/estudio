/* Library feature: folders and documents (Markdown notes, Excalidraw boards, Mermaid diagrams and
   handwritten notebooks), the file tree, editors, exports (Markdown, PDF, SVG) and their actions. */
import { DIAGRAMS, docIcon } from "../../core/diagrams.js";
import { I18N, T } from "../../core/i18n.js";
import { docTitle, docs, folderPath, folders, projects } from "../../core/queries.js";
import { S, Store } from "../../core/store.js";
import { U } from "../../core/util.js";
import { emptyBox, foot, pageHead } from "../../shared/ui/components.js";
import { $, $$, LS, fileName, saveBlob } from "../../shared/ui/dom.js";
import { ICONS } from "../../shared/ui/icons.js";
import { MD } from "../../shared/ui/md.js";
import { Shell } from "../../shared/ui/shell.js";
import { THEME } from "../../shared/ui/theme.js";
import { UI } from "../../shared/ui/ui.js";

const closeModal = UI.closeModal;
const confirmed = UI.confirmed;
const esc = U.esc;
const fmt = U.fmt;
const icon = ICONS.icon;
const mdNote = MD.note;
const mdStrip = MD.stripTitle;
const openModal = UI.openModal;
const theme = THEME.theme;
const toast = UI.toast;

const views = {};

function ago(iso) {
  if (!iso) return ""; var m = Math.round((Date.now() - new Date(iso)) / 60000);
  return m < 1 ? T("just_now") : m < 60 ? T("min_ago", { n: m }) : m < 1440 ? T("h_ago", { n: Math.round(m / 60) }) : fmt(new Date(iso), { day: "numeric", month: "short" });
}

var noteSel = "", noteQ = "";

// ---- biblioteca: carpetas, notas (Markdown) y pizarras (Excalidraw) ----
// After the library renders: mount the open notebook's canvas and draw Mermaid diagrams.
function libMounted(r) {
  if (r !== "notas") return;
  if ($("#inkPages")) { var inb = Store.get(noteSel); if (inb) inkMount(inb); }
  var dv = $("#diagView"), dc = $("#diagCode"); if (dv && dc) renderMermaid(dv, dc.value); renderMdDiagrams($("#notePrev"));
}

var openFolders = JSON.parse(LS.getItem("es.open") || "{}"), folderSel = "", noteMode = LS.getItem("es.nmode") || "edit";

function fileRow(x, depth, cur) {
  return '<button class="tr-row file' + (cur && cur.id === x.id ? " on" : "") + '" style="--d:' + depth + '" data-action="open-doc" data-id="' + x.id + '"><span class="tr-caret"></span>' + icon(docIcon(x)) + '<span class="tr-name">' + esc(docTitle(x)) + "</span>" + (x.data.pinned ? icon("pin", "mini") : "") + "</button>";
}

function treeHTML(parent, depth, cur, ds) {
  var html = "";
  folders().filter(function (f) { return (f.data.parent || "") === parent; }).forEach(function (f) {
    var open = !!openFolders[f.id], n = ds.filter(function (x) { return x.data.folder === f.id; }).length;
    html += '<div class="tr-row folder' + (folderSel === f.id ? " sel" : "") + '" style="--d:' + depth + '" data-action="toggle-folder" data-id="' + f.id + '"><span class="tr-caret' + (open ? " open" : "") + '">' + icon("right") + "</span>" + icon("folder") +
      '<span class="tr-name">' + esc(f.data.name) + '</span><span class="tr-n">' + (n || "") + '</span><span class="tr-acts"><span data-action="new-pick" data-id="' + f.id + '" title="' + T("nc_title") + '">' + icon("plus") + '</span><span data-action="folder-menu" data-id="' + f.id + '" title="' + T("edit") + '">' + icon("dots") + "</span></span></div>";
    if (open) html += treeHTML(f.id, depth + 1, cur, ds);
  });
  ds.filter(function (x) { return (x.data.folder || "") === parent; }).sort(function (a, b) { return (b.data.pinned ? 1 : 0) - (a.data.pinned ? 1 : 0) || docTitle(a).localeCompare(docTitle(b)); }).forEach(function (x) { html += fileRow(x, depth, cur); });
  return html;
}

views.notas = function () {
  var ds = docs(), q = noteQ.toLowerCase();
  var cur = noteSel ? Store.get(noteSel) : null; if (cur && ["note", "board", "diagram", "notebook"].indexOf(cur.kind) < 0) cur = null;
  var list;
  if (q) {
    var hits = ds.filter(function (x) { return (docTitle(x) + " " + (x.data.body || "")).toLowerCase().indexOf(q) >= 0; });
    list = hits.length ? hits.map(function (x) { var fp = folderPath(x.data.folder).map(function (f) { return f.data.name; }).join(" / "); return fileRow(x, 0, cur).replace("</button>", (fp ? '<span class="tr-path">' + esc(fp) + "</span>" : "") + "</button>"); }).join("") : '<p class="small muted" style="padding:10px">' + T("no_results") + "</p>";
  } else list = ds.length || folders().length ? treeHTML("", 0, cur, ds) : emptyBox("folder", T("lib_empty"));
  var side = '<div class="n-side"><div class="n-tools"><div class="n-search">' + icon("search") + '<input id="noteQ" placeholder="' + T("search_notes") + '" value="' + esc(noteQ) + '"></div>' +
    '<button class="btn ghost small icon-only" data-action="new-folder" title="' + T("new_folder") + '">' + icon("folderplus") + "</button></div>" +
    '<div class="n-list tree" data-action="tree-bg">' + list + "</div>" +
    '<div class="n-foot"><button class="btn primary small" data-action="new-pick" data-id="' + folderSel + '">' + icon("plus") + T("nc_new") + '</button><button class="btn ghost small" data-action="new-folder">' + icon("folderplus") + T("new_folder") + "</button></div></div>";
  var ed;
  if (cur) {
    var d = cur.data, crumbs = folderPath(d.folder).map(function (f) { return esc(f.data.name); });
    var folderOpts = '<option value="">' + T("root") + "</option>" + (function walk(par, pre) { return folders().filter(function (f) { return (f.data.parent || "") === par; }).map(function (f) { return '<option value="' + f.id + '"' + (d.folder === f.id ? " selected" : "") + ">" + pre + esc(f.data.name) + "</option>" + walk(f.id, pre + "— "); }).join(""); })("", "");
    var bar = '<div class="n-bar"><button class="btn ghost small icon-only n-back" data-action="close-note">' + icon("left") + "</button>" +
      '<button class="btn ghost small icon-only hide-sm" data-action="tree-toggle" title="' + T("tree_toggle") + '">' + icon("sidebar") + "</button>" +
      '<label class="btn ghost small icon-only sel-ic" title="' + T("move_to") + '">' + icon("folder") + '<select id="docFolder">' + folderOpts + "</select></label>" +
      '<button class="btn ghost small icon-only" data-action="doc-full" title="' + T("full_screen") + '">' + icon("expand") + "</button>" +
      '<span class="spacer"></span><span class="small muted nowrap" id="noteSaved">' + ago(cur.updated_at) + "</span>";
    if (cur.kind === "diagram") {
      ed = '<div class="n-editor dged" data-keep>' + bar + '<a class="btn ghost small" target="_blank" rel="noopener" href="https://mermaid.js.org/intro/syntax-reference.html" title="Docs">' + T("syntax") + "</a>" +
        '<button class="btn ghost small icon-only" data-action="dl-svg" title="SVG">' + icon("download") + '</button><button class="btn ghost small icon-only" data-action="dl-pdf" title="PDF">' + icon("printer") + '</button><button class="btn ghost small icon-only" data-action="del-note" title="' + T("delete") + '">' + icon("trash") + "</button></div>" +
        '<input id="noteTitle" class="n-title small-t" placeholder="' + T("untitled") + '" value="' + esc(d.title || "") + '">' +
        '<div class="n-panes"><textarea id="diagCode" class="n-body code" spellcheck="false">' + esc(d.code || "") + '</textarea><div class="mmd big" id="diagView"><div class="small muted">' + T("loading") + "</div></div></div></div>";
    } else if (cur.kind === "notebook") {
      ed = '<div class="n-editor inked" data-keep data-keep-always>' + bar + '<button class="btn ghost small icon-only" data-action="ink-pdf" title="' + T("dl_pdf") + '">' + icon("printer") + '</button><button class="btn ghost small icon-only" data-action="del-note" title="' + T("delete") + '">' + icon("trash") + "</button></div>" +
        '<input id="noteTitle" class="n-title small-t" placeholder="' + T("untitled") + '" value="' + esc(d.title || "") + '">' + inkToolbar(d) + '<div class="ink-pages" id="inkPages"></div></div>';
    } else if (cur.kind === "board") {
      ed = '<div class="n-editor wbed" data-keep data-keep-always>' + bar + '<button class="btn ghost small icon-only" data-action="del-note" title="' + T("delete") + '">' + icon("trash") + "</button></div>" +
        '<input id="noteTitle" class="n-title small-t" placeholder="' + T("untitled") + '" value="' + esc(d.title || "") + '">' +
        '<iframe id="wbFrame" class="wb-frame" src="src/features/library/board.html" title="Whiteboard"></iframe></div>';
    } else {
      var seg = '<div class="seg mini">' + [["edit", "pen"], ["split", "columns"], ["preview", "eye"]].map(function (m) { return '<button class="' + (noteMode === m[0] ? "on" : "") + '" data-action="note-mode" data-m="' + m[0] + '" title="' + T("mode_" + m[0]) + '">' + icon(m[1]) + "</button>"; }).join("") + "</div>";
      ed = '<div class="n-editor mode-' + noteMode + '" data-keep>' + bar + seg +
        '<select id="noteProj" class="small-sel hide-sm"><option value="">' + T("no_project") + "</option>" + projects().map(function (p) { return '<option value="' + p.id + '"' + (d.project === p.id ? " selected" : "") + ">" + esc(p.data.name) + "</option>"; }).join("") + "</select>" +
        '<button class="btn ghost small icon-only' + (d.pinned ? " on" : "") + '" data-action="pin-note" title="' + T("pin") + '">' + icon("pin") + "</button>" +
        '<button class="btn ghost small icon-only" data-action="ask-bit-note" title="Bit">' + icon("sparkle") + "</button>" +
        '<button class="btn ghost small icon-only" data-action="dl-md" title="' + T("dl_md") + '">' + icon("download") + "</button>" +
        '<button class="btn ghost small icon-only" data-action="dl-pdf" title="' + T("dl_pdf") + '">' + icon("printer") + "</button>" +
        '<button class="btn ghost small icon-only" data-action="del-note" title="' + T("delete") + '">' + icon("trash") + "</button></div>" +
        '<input id="noteTitle" class="n-title" placeholder="' + T("untitled") + '" value="' + esc(d.title || "") + '">' +
        '<div class="n-panes"><textarea id="noteBody" class="n-body" spellcheck="true" placeholder="' + T("note_ph") + '">' + esc(mdStrip(d.body, d.title)) + "</textarea>" +
        '<div class="n-preview md" id="notePrev">' + (mdNote(d.body, d.title) || '<p class="muted">' + T("empty_note") + "</p>") + "</div></div></div>";
    }
  } else ed = '<div class="n-editor n-none">' + emptyBox("note", T("pick_note")) + '<div class="row" style="justify-content:center;gap:8px;margin-top:-6px"><button class="btn primary" data-action="new-pick" data-id="' + folderSel + '">' + icon("plus") + T("nc_new") + '</button><button class="btn" data-action="new-folder">' + icon("folderplus") + T("new_folder") + "</button></div></div>";
  return pageHead(T("nav_notes"), T("sub_notes"), '<button class="btn" data-action="new-folder">' + icon("folderplus") + T("new_folder") + '</button><button class="btn primary" data-action="new-pick" data-id="' + folderSel + '">' + icon("plus") + T("nc_new") + "</button>") + '<div class="notes' + (cur ? " editing" : "") + (treeOff && cur ? " tree-off" : "") + '">' + side + ed + "</div>";
};

var noteTimer = null;

function saveNoteSoon() {
  clearTimeout(noteTimer);
  // Capture what was typed now: a re-render before the timer fires would reset the fields.
  var t = $("#noteTitle"), b = $("#noteBody");
  var title = t ? t.value : null, body = b ? b.value : null;
  // Never say "Saved" while a newer edit is still waiting to be written.
  var pending = $("#noteSaved"); if (pending) pending.textContent = T("saving");
  noteTimer = setTimeout(function () {
    var n = Store.get(noteSel); if (!n) return;
    var nextTitle = title == null ? n.data.title : title;
    Store.put(n.kind, Object.assign({}, n.data, { title: nextTitle, body: body == null ? n.data.body : mdStrip(body, nextTitle) }), n.id);
    var sv = $("#noteSaved"); if (sv) sv.textContent = T("saved");
  }, 450);
}

function bindLibraryEvents() {
  document.addEventListener("input", function (e) {
    var id = e.target.id;
    if (id === "noteTitle" || id === "noteBody") { saveNoteSoon(); if (id === "noteBody" || id === "noteTitle") { var nbv = $("#noteBody"); if (!nbv) return; var pv = $("#notePrev"); if (pv) { pv.innerHTML = mdNote(nbv.value, ($("#noteTitle") || {}).value); clearTimeout(pv._mt); pv._mt = setTimeout(function () { renderMdDiagrams(pv); }, 600); } } }
    else if (id === "delWord") { var go = $("#delGo"); if (go) go.disabled = e.target.value.trim().toUpperCase() !== T("del_acct_word").toUpperCase(); }
    else if (id === "noteQ") { noteQ = e.target.value; var pos = e.target.selectionStart; Shell.render(); var q = $("#noteQ"); if (q) { q.focus(); q.setSelectionRange(pos, pos); } }
  });
  document.addEventListener("keydown", function (e) {
    if (e.target.id !== "noteBody") return;
    var ta = e.target;
    if (e.key === "Tab") { e.preventDefault(); var st = ta.selectionStart; ta.setRangeText("  ", st, ta.selectionEnd, "end"); saveNoteSoon(); }
    else if (e.key === "Enter") { // continuar listas
      var before = ta.value.slice(0, ta.selectionStart), line = before.slice(before.lastIndexOf("\n") + 1), m = line.match(/^(\s*)([-*] \[[ xX]\] |[-*] |(\d+)[.)] )/);
      if (!m) return;
      e.preventDefault();
      if (line.trim() === m[2].trim()) { ta.setRangeText("", ta.selectionStart - line.length, ta.selectionStart, "end"); }
      else { var nxt = m[3] ? (+m[3] + 1) + ". " : m[2].replace(/\[[xX]\]/, "[ ]"); ta.setRangeText("\n" + m[1] + nxt, ta.selectionStart, ta.selectionEnd, "end"); }
      ta.dispatchEvent(new Event("input", { bubbles: true }));
    }
  });
  document.addEventListener("change", function (e) {
    if (e.target.id === "noteProj" && noteSel) Store.patch(noteSel, { project: e.target.value });
    if (e.target.id === "docFolder" && noteSel) { var fd = e.target.value; Store.patch(noteSel, { folder: fd }); if (fd) openFolders[fd] = 1; folderPath(fd).forEach(function (f) { openFolders[f.id] = 1; }); LS.setItem("es.open", JSON.stringify(openFolders)); Shell.reroute(); Shell.render(); }
  });
  // board <-> iframe
  window.addEventListener("message", function (e) {
    if (e.origin !== location.origin || !e.data || e.data.src !== "estudio-board") return;
    var b = noteSel ? Store.get(noteSel) : null, fr = $("#wbFrame"); if (!b || b.kind !== "board" || !fr) return;
    if (e.data.type === "ready") fr.contentWindow.postMessage({ src: "estudio-app", type: "load", scene: b.data.scene || "", theme: document.documentElement.getAttribute("data-theme"), lang: I18N.lang }, location.origin);
    if (e.data.type === "change") { Store.put("board", Object.assign({}, Store.get(b.id).data, { scene: e.data.scene }), b.id); var sv = $("#noteSaved"); if (sv) sv.textContent = T("saved"); }
  });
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
  document.addEventListener("input", function (e) {
    if (e.target.id !== "diagCode") return;
    clearTimeout(diagTimer);
    diagTimer = setTimeout(function () { var n = Store.get(noteSel); if (!n) return; Store.put("diagram", Object.assign({}, n.data, { code: e.target.value }), n.id); var sv = $("#noteSaved"); if (sv) sv.textContent = T("saved"); renderMermaid($("#diagView"), e.target.value); }, 350);
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && document.body.classList.contains("doc-full")) docFull(false); });
  window.addEventListener("hashchange", function () { if (!/^#notas/.test(location.hash)) docFull(false); });
}

function newDoc(kind, pre) {
  var base = kind === "notebook" ? { title: "", paper: "lined", pages: [{ s: [] }], project: "", folder: folderSel } : kind === "board" ? { title: "", scene: "", project: "", folder: folderSel } : kind === "diagram" ? { title: "", type: "flow", code: "", project: "", folder: folderSel } : { title: "", body: "", project: "", pinned: false, folder: folderSel };
  var n = Store.put(kind, Object.assign(base, pre || {}));
  if (n.data.folder) { folderPath(n.data.folder).forEach(function (f) { openFolders[f.id] = 1; }); LS.setItem("es.open", JSON.stringify(openFolders)); }
  noteSel = n.id; noteQ = ""; Shell.reroute(); if (location.hash !== "#notas") location.hash = "#notas"; else Shell.render();
  setTimeout(function () { var t = $("#noteTitle"); if (t && !(pre && pre.title)) t.focus(); }, 60);
  return n;
}

function newNote(pre) { return newDoc("note", pre); }

function folderForm(f, parent) {
  var d = f ? f.data : { name: "", parent: parent || "" };
  openModal("<h2>" + T(f ? "edit_folder" : "new_folder") + "</h2>" + '<label class="f">' + T("name") + '</label><input id="fdName" value="' + esc(d.name) + '" placeholder="' + T("folder_ph") + '">' +
    (f ? "" : '<p class="small muted" style="margin:10px 0 0">' + T("inside") + ": " + (parent ? esc(folderPath(parent).map(function (x) { return x.data.name; }).join(" / ")) : T("root")) + "</p>") +
    foot("del-folder", f && f.id, f ? '<button class="btn ghost" data-action="sub-folder" data-id="' + f.id + '">' + icon("folderplus") + T("subfolder") + "</button>" : "", "save-folder") + '<input type="hidden" id="fdParent" value="' + esc(d.parent || "") + '">');
}

views.pizarra = function () { location.replace("#notas"); return views.notas(); };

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

var diagTimer = null;

function newChooser(folder) {
  var eng = (S().mode || "student") === "engineer";
  var dg = Object.keys(DIAGRAMS).map(function (k) { return '<button class="nc-item" data-action="new-diagram" data-t="' + k + '" data-id="' + esc(folder || "") + '">' + icon(DIAGRAMS[k].ic) + "<b>" + T("dg_" + k) + "</b><span>" + T("dgd_" + k) + "</span></button>"; }).join("");
  var basic = '<button class="nc-item" data-action="new-in" data-k="notebook" data-id="' + esc(folder || "") + '">' + icon("notebook") + "<b>" + T("notebook") + "</b><span>" + T("nc_notebook") + '</span></button><button class="nc-item" data-action="new-in" data-k="note" data-id="' + esc(folder || "") + '">' + icon("note") + "<b>" + T("note") + "</b><span>" + T("nc_note") + '</span></button><button class="nc-item" data-action="new-in" data-k="board" data-id="' + esc(folder || "") + '">' + icon("pen") + "<b>" + T("nav_board") + "</b><span>" + T("nc_board") + "</span></button>";
  openModal("<h2>" + T("nc_title") + "</h2>" + (folder ? '<p class="small muted" style="margin:-4px 0 12px">' + icon("folder", "mini") + " " + esc(folderPath(folder).map(function (f) { return f.data.name; }).join(" / ")) + "</p>" : "") +
    (eng ? '<div class="mp-sec">' + T("diagrams") + '</div><div class="nc-grid">' + dg + '</div><div class="mp-sec">' + T("docs") + '</div><div class="nc-grid">' + basic + "</div>"
      : '<div class="nc-grid">' + basic + '</div><div class="mp-sec">' + T("diagrams") + '</div><div class="nc-grid">' + dg + "</div>") +
    '<div class="modal-foot"><span class="spacer"></span><button class="btn" data-action="close-modal">' + T("cancel") + "</button></div>");
}

var treeOff = LS.getItem("es.tree") === "off";

function docFull(on) { document.body.classList.toggle("doc-full", on); var b = $('[data-action="doc-full"]'); if (b) b.innerHTML = icon(on ? "shrink" : "expand"); }

function exportMd() {
  var n = Store.get(noteSel); if (!n) return;
  var body = n.data.body || "", t = n.data.title || "";
  if (t && !/^\s*#\s/.test(body)) body = "# " + t + "\n\n" + body;
  saveBlob(new Blob([body], { type: "text/markdown;charset=utf-8" }), fileName(t) + ".md");
}

// PDF: opens a clean print page with the rendered note; the browser's "Save as PDF" does the rest.
function exportPdf() {
  var n = Store.get(noteSel); if (!n) return;
  var html = n.kind === "diagram" ? (($("#diagView") || {}).innerHTML || "") : mdNote(n.data.body, n.data.title);
  var w = window.open("", "_blank"); if (!w) { toast(T("dl_popup")); return; }
  var css = "body{font:15px/1.65 Geist,system-ui,sans-serif;color:#18181b;max-width:760px;margin:40px auto;padding:0 28px}h1.doc{font-size:30px;margin:0 0 4px}.meta{color:#71717a;font-size:12px;margin-bottom:22px}" +
    "h1,h2,h3{line-height:1.25}h2{font-size:21px;border-bottom:1px solid #e4e4e7;padding-bottom:6px;margin-top:26px}h3{font-size:17px;color:#5b4bd6}" +
    "table{border-collapse:collapse;width:100%;font-size:13.5px;margin:10px 0}th,td{border:1px solid #e4e4e7;padding:7px 11px;text-align:left;vertical-align:top}th{background:#f4f4f5}" +
    "pre{background:#f4f4f5;border-radius:8px;padding:12px;overflow:auto;font-size:12.5px}code{font-family:'Geist Mono',monospace;background:#f4f4f5;padding:1px 4px;border-radius:4px}pre code{background:none;padding:0}" +
    "blockquote{border-left:3px solid #7c6cff;margin:10px 0;padding:6px 14px;background:#f5f3ff}mark{background:#fef08a}.callout{border:1px solid #d4d4d8;border-radius:10px;padding:10px 14px;margin:10px 0}.callout>b{display:block;font-size:11px;text-transform:uppercase}" +
    ".fc{border:1px solid #e4e4e7;border-radius:10px;padding:10px 14px;margin:8px 0;break-inside:avoid}.fc-q{font-weight:600}.fc-a{margin-top:6px;padding-top:6px;border-top:1px dashed #d4d4d8;color:#3f3f46}.fc-hint{display:none}" +
    "li.todo{list-style:none}li.todo:before{content:'\\2610  '}li.todo.ok:before{content:'\\2611  '}li{margin-left:calc(var(--in,0) * 20px)}.gap{height:8px}svg{max-width:100%;height:auto}@page{margin:16mm}";
  w.document.write("<!DOCTYPE html><html><head><meta charset='utf-8'><title>" + esc(fileName(n.data.title)) + "</title><style>" + css + "</style></head><body><h1 class='doc'>" + esc(n.data.title || T("untitled")) + "</h1><div class='meta'>Estudio · " + esc(fmt(new Date(), { day: "numeric", month: "long", year: "numeric" })) + "</div>" + html + "</body></html>");
  w.document.close(); setTimeout(function () { w.focus(); w.print(); }, 400);
}

function downloadSVG() {
  var svg = $("#diagView svg"), n = Store.get(noteSel); if (!svg || !n) return;
  var blob = new Blob([new XMLSerializer().serializeToString(svg)], { type: "image/svg+xml" }), a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = (n.data.title || "diagram").replace(/[^\w\-áéíóúñ ]/gi, "_") + ".svg"; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
}

const actions = {
  "new-note": function (el, id, e) {
    newNote();
  },
  "new-in": function (el, id, e) {
    closeModal(); if (el.getAttribute("data-id")) { folderSel = el.getAttribute("data-id"); openFolders[folderSel] = 1; LS.setItem("es.open", JSON.stringify(openFolders)); } newDoc(el.getAttribute("data-k") === "board" ? "board" : el.getAttribute("data-k") === "notebook" ? "notebook" : "note");
  },
  "open-doc": function (el, id, e) {
    noteSel = id; Ink.id = null; Shell.reroute(); Shell.render();
  },
  "close-note": function (el, id, e) {
    noteSel = ""; Shell.reroute(); Shell.render();
  },
  "toggle-folder": function (el, id, e) {
    if (openFolders[id] && folderSel === id) delete openFolders[id]; else openFolders[id] = 1; folderSel = id; LS.setItem("es.open", JSON.stringify(openFolders)); Shell.reroute(); Shell.render();
  },
  "tree-bg": function (el, id, e) {
    folderSel = ""; Shell.reroute(); Shell.render();
  },
  "new-folder": function (el, id, e) {
    folderForm(null, folderSel);
  },
  "sub-folder": function (el, id, e) {
    folderForm(null, id);
  },
  "folder-menu": function (el, id, e) {
    folderForm(Store.get(id));
  },
  "save-folder": function (el, id, e) {
    var fdn = $("#fdName").value.trim(); if (!fdn) { toast(T("t_need_title")); return; }
    var ofd = id ? Store.get(id) : null, par = $("#fdParent").value;
    var nf = Store.put("folder", Object.assign({}, ofd ? ofd.data : { parent: par }, { name: fdn }), id || null);
    if (par) openFolders[par] = 1; openFolders[nf.id] = 1; folderSel = nf.id; LS.setItem("es.open", JSON.stringify(openFolders)); closeModal(); Shell.reroute(); Shell.render();
  },
  "del-folder": function (el, id, e) {
    if (!confirmed(el, T("t_del_folder"), T("delete"), true)) return;
    var dfp = (Store.get(id) || { data: {} }).data.parent || "";
    docs().forEach(function (x) { if (x.data.folder === id) Store.patch(x.id, { folder: dfp }); });
    folders().forEach(function (f) { if (f.data.parent === id) Store.patch(f.id, { parent: dfp }); });
    Store.remove(id); folderSel = dfp; closeModal(); Shell.reroute(); Shell.render();
  },
  "note-mode": function (el, id, e) {
    noteMode = el.getAttribute("data-m"); LS.setItem("es.nmode", noteMode); var ne = $(".n-editor"); if (ne) { ne.className = ne.className.replace(/mode-\w+/, "mode-" + noteMode); $$(".seg.mini button", ne).forEach(function (b) { b.classList.toggle("on", b === el); }); }
  },
  "fc-flip": function (el, id, e) {
    el.classList.toggle("open");
  },
  "md-check": function (el, id, e) {
    var mb = $("#noteBody"), ln = +el.getAttribute("data-ln"); if (!mb) return;
    var ls = mb.value.split("\n"); ls[ln] = /\[ \]/.test(ls[ln]) ? ls[ln].replace("[ ]", "[x]") : ls[ln].replace(/\[[xX]\]/, "[ ]"); mb.value = ls.join("\n"); mb.dispatchEvent(new Event("input", { bubbles: true }));
  },
  "pin-note": function (el, id, e) {
    var nn = Store.get(noteSel); Store.patch(noteSel, { pinned: !nn.data.pinned }); Shell.reroute(); Shell.render();
  },
  "del-note": function (el, id, e) {
    if (confirmed(el, T("t_del_note"), T("delete"), true)) { Store.remove(noteSel); noteSel = ""; Shell.reroute(); Shell.render(); }
  },
  "new-board": function (el, id, e) {
    newDoc("board");
  },
  "new-pick": function (el, id, e) {
    newChooser(el.getAttribute("data-id") || folderSel);
  },
  "new-diagram": function (el, id, e) {
    closeModal(); var nf2 = el.getAttribute("data-id"); if (nf2) folderSel = nf2; var dt = el.getAttribute("data-t"); newDoc("diagram", { title: T("dg_" + dt), type: dt, code: DIAGRAMS[dt].code });
  },
  "dl-svg": function (el, id, e) {
    downloadSVG();
  },
  "dl-md": function (el, id, e) {
    exportMd();
  },
  "tree-toggle": function (el, id, e) {
    treeOff = !treeOff; LS.setItem("es.tree", treeOff ? "off" : ""); var nt = $(".notes"); if (nt) nt.classList.toggle("tree-off", treeOff);
  },
  "doc-full": function (el, id, e) {
    docFull(!document.body.classList.contains("doc-full"));
  },
  "dl-pdf": function (el, id, e) {
    exportPdf();
  },
  "close-modal": function (el, id, e) {
    closeModal();
  },
};

// ---- commands other features use (Shell.command("library.x", ...)) ----
// Open a document in the library, clearing any search that could hide it.
function openDoc(id) {
  noteQ = ""; noteSel = id; Ink.id = null; Shell.reroute();
  if (location.hash !== "#notas") location.hash = "#notas"; else Shell.render();
}
// Show a folder (and the folders above it) with no document open.
function openFolder(fid) {
  folderSel = fid; folderPath(fid).forEach(function (p) { openFolders[p.id] = 1; }); noteSel = ""; Shell.reroute();
  if (location.hash !== "#notas") location.hash = "#notas"; else Shell.render();
}
function revealFolder(fid) { openFolders[fid] = 1; LS.setItem("es.open", JSON.stringify(openFolders)); }

// inkActions are the notebook toolbar's data-actions; they join the library's.
Object.assign(actions, inkActions);
bindLibraryEvents();

Shell.provide("library.open", openDoc);
Shell.provide("library.openFolder", openFolder);
Shell.provide("library.revealFolder", revealFolder);
Shell.provide("library.current", function () { return noteSel; });
Shell.provide("library.newDoc", newDoc);
Shell.provide("library.newNote", function (preset) { noteQ = ""; return newNote(preset); });
Shell.provide("library.newChooser", function () { newChooser(folderSel); });

const LibraryFeature = { views, actions, mounted: libMounted };

export { LibraryFeature };
