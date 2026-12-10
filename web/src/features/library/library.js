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
import { bindDiagramEvents, diagramActions, diagramModeSwitch, drawDiagram } from "./diagram-editor.js";
import { renderMdDiagrams } from "./diagrams.js";
import { Ink, bindNotebookEvents, inkActions, inkMount, inkToolbar } from "./notebook.js";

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
  drawDiagram(); renderMdDiagrams($("#notePrev"));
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
      ed = '<div class="n-editor dged" data-keep data-id="' + esc(cur.id) + '">' + bar + diagramModeSwitch(d.code || "") + '<a class="btn ghost small dg-syntax" target="_blank" rel="noopener" href="https://mermaid.js.org/intro/syntax-reference.html" title="' + esc(T("syntax")) + '" aria-label="' + esc(T("syntax")) + '">' + icon("book") + '<span class="dg-t">' + T("syntax") + "</span></a>" +
        '<button class="btn ghost small icon-only" data-action="dl-svg" title="SVG">' + icon("download") + '</button><button class="btn ghost small icon-only" data-action="dl-pdf" title="PDF">' + icon("printer") + '</button><button class="btn ghost small icon-only" data-action="del-note" title="' + T("delete") + '">' + icon("trash") + "</button></div>" +
        '<input id="noteTitle" class="n-title small-t" placeholder="' + T("untitled") + '" value="' + esc(d.title || "") + '">' +
        '<div class="dg-panel" id="dgPanel"></div><div class="n-panes"><textarea id="diagCode" class="n-body code" spellcheck="false">' + esc(d.code || "") + '</textarea><div class="mmd big" id="diagView"><div class="small muted">' + T("loading") + "</div></div></div></div>";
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
  document.addEventListener("input", function (e) {
    if (e.target.id !== "diagCode") return;
    clearTimeout(diagTimer);
    diagTimer = setTimeout(function () { var n = Store.get(noteSel); if (!n) return; Store.put("diagram", Object.assign({}, n.data, { code: e.target.value }), n.id); var sv = $("#noteSaved"); if (sv) sv.textContent = T("saved"); drawDiagram(); }, 350);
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
// diagramActions are the visual diagram editor's (#102).
Object.assign(actions, diagramActions);
bindLibraryEvents();
bindNotebookEvents();
bindDiagramEvents();

Shell.provide("library.open", openDoc);
Shell.provide("library.openFolder", openFolder);
Shell.provide("library.revealFolder", revealFolder);
Shell.provide("library.current", function () { return noteSel; });
Shell.provide("library.newDoc", newDoc);
Shell.provide("library.newNote", function (preset) { noteQ = ""; return newNote(preset); });
Shell.provide("library.newChooser", function () { newChooser(folderSel); });

const LibraryFeature = { views, actions, mounted: libMounted };

export { LibraryFeature };
