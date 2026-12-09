/* Bit, the AI study assistant: the chat panel, its context about the user's day, the tools the model
   can call (create tasks, notes, events...), file attachments, and the chat synced across devices (#36). */
import { ESTUDIO_CONFIG as CFG } from "../../core/config.js";
import { T } from "../../core/i18n.js";
import { ChatSync, Store } from "../../core/store.js";
import { Sync } from "../../core/sync.js";
import { U } from "../../core/util.js";
import { avatarInner } from "../../shared/ui/avatar.js";
import { BIT } from "../../shared/ui/bit.js";
import { $, LS, fileName } from "../../shared/ui/dom.js";
import { ICONS } from "../../shared/ui/icons.js";
import { MD } from "../../shared/ui/md.js";
import { Shell } from "../../shared/ui/shell.js";
import { UI } from "../../shared/ui/ui.js";
import { applyTool, bitContext } from "./tools.js";

const botSVG = BIT.botSVG;
const confirmed = UI.confirmed;
const esc = U.esc;
const firstName = BIT.firstName;
const icon = ICONS.icon;
const mdLite = MD.lite;
const toast = UI.toast;

// ===================== Bit con IA =====================
// El chat se guarda en este dispositivo. Los mensajes van a la función "bit" de Supabase, que llama al modelo.
var Chat = { msgs: JSON.parse(LS.getItem("es.chat") || "[]"), busy: false, file: null, open: false };

function chatSave() {
  if (Chat.msgs.length > 80) Chat.msgs = Chat.msgs.slice(firstUserText(Chat.msgs.length - 60));
  LS.setItem("es.chat", JSON.stringify(Chat.msgs));
  if (!Chat.busy) ChatSync.save(Chat.msgs); // the other devices get the finished turn (#36)
}

// Another device changed the chat: take it (#36).
function chatSynced() {
  var x = ChatSync.incoming();
  if (x && !Chat.busy) {
    Chat.msgs = x.deleted ? [] : ChatSync.toMsgs(x.data.msgs);
    LS.setItem("es.chat", JSON.stringify(Chat.msgs)); ChatSync.seen(x); drawChat();
  } else if (!LS.getItem("es.chat") && Chat.msgs.length && !Chat.busy) {
    Chat.msgs = []; drawChat(); // the account changed and its local chat was wiped
  }
}

function firstUserText(from) { for (var i = Math.max(0, from); i < Chat.msgs.length; i++) { var m = Chat.msgs[i]; if (m.role === "user" && !(Array.isArray(m.content) && m.content[0] && m.content[0].type === "tool_result")) return i; } return 0; }

// --- red ---
function bitCall() {
  return Sync.refresh().then(function () {
    return fetch(CFG.supabaseUrl + "/functions/v1/bit", { method: "POST", headers: { apikey: CFG.supabaseKey, Authorization: "Bearer " + Sync.session.access_token, "Content-Type": "application/json" }, body: JSON.stringify({ provider: "groq", messages: Chat.msgs.filter(function (m) { return !m.local; }).map(function (m) { return { role: m.role, content: m.content }; }) }) });
  }).then(function (r) { return r.json().then(function (j) { j._status = r.status; return j; }); });
}

function bitError(j) {
  var e = (j && j.error) || "net";
  var k = e === "missing_key" ? "bit_err_key" : e === "bad_key" ? "bit_err_badkey" : e === "rate_limited" ? "bit_err_rate" : e === "unauthorized" ? "bit_err_auth" : e === "too_long" ? "bit_err_long" : (j && j._status === 404) ? "bit_err_deploy" : "bit_err";
  Chat.msgs.push({ role: "assistant", local: true, content: [{ type: "text", text: T(k, { p: "GROQ_API_KEY" }) }] });
}

function bitLoop(rounds) {
  return bitCall().then(function (j) {
    if (!j || j.error || !j.content) { bitError(j); return; }
    if (j.stop_reason === "refusal") { Chat.msgs.push({ role: "assistant", local: true, content: [{ type: "text", text: T("bit_refusal") }] }); return; }
    Chat.msgs.push({ role: "assistant", content: j.content });
    var uses = j.content.filter(function (b) { return b.type === "tool_use"; });
    if (!uses.length) return;
    var results = [], cards = [];
    uses.forEach(function (u) { var r; try { r = applyTool(u.name, u.input); } catch (err) { r = { ok: false, msg: String(err.message || err) }; } results.push({ type: "tool_result", tool_use_id: u.id, content: r.msg, is_error: !r.ok }); if (r.card) cards.push(r.card); });
    Chat.msgs.push({ role: "user", content: results, cards: cards });
    chatSave(); Shell.render(); drawChat();
    if (rounds > 0) return bitLoop(rounds - 1);
  });
}

function bitSend(text) {
  text = (text || "").trim(); var f = Chat.file;
  if ((!text && !f) || Chat.busy) return;
  if (!Sync.session) { toast(T("bit_need_acct"), 3500); return; }
  if (!navigator.onLine) { toast(T("bit_offline")); return; }
  var content = [{ type: "text", text: bitContext() }];
  if (f) content.push({ type: "text", text: "<document name=\"" + f.name.replace(/"/g, "") + "\">\n" + f.text + "\n</document>" });
  content.push({ type: "text", text: text || T("bit_doc_default") });
  Chat.msgs.push({ role: "user", content: content, show: text, fileName: f ? f.name : "" });
  Chat.file = null; Chat.busy = true; chatSave(); drawChat();
  bitLoop(6).catch(function () { bitError(null); }).then(function () { Chat.busy = false; chatSave(); drawChat(); Shell.render(); });
}

// --- archivos: PDF (pdf.js), texto y Markdown ---
function readFile(file) {
  if (/\.pdf$/i.test(file.name) || file.type === "application/pdf") {
    return import("https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.min.mjs").then(function (pdfjs) {
      pdfjs.GlobalWorkerOptions.workerSrc = "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs";
      return file.arrayBuffer().then(function (buf) { return pdfjs.getDocument({ data: buf }).promise; }).then(function (doc) {
        var pages = [], n = Math.min(doc.numPages, 80);
        var next = function (i) { if (i > n) return Promise.resolve(pages.join("\n\n")); return doc.getPage(i).then(function (pg) { return pg.getTextContent(); }).then(function (tc) { pages.push("[page " + i + "]\n" + tc.items.map(function (it) { return it.str + (it.hasEOL ? "\n" : " "); }).join("")); return next(i + 1); }); };
        return next(1);
      });
    });
  }
  return file.text();
}

// --- interfaz ---
function chatHTML() {
  var out = [];
  Chat.msgs.forEach(function (m) {
    if (m.role === "user") {
      if (m.cards && m.cards.length) out.push('<div class="bit-cards">' + m.cards.map(function (c) { return '<a class="bit-card" ' + (c.doc ? 'data-action="open-doc" data-id="' + c.doc + '" href="#notas"' : c.pid ? 'data-action="pick-project" data-id="' + c.pid + '" href="#proyectos"' : 'href="' + c.href + '"') + ">" + icon(c.ic) + "<span><b>" + esc(c.t) + "</b>" + esc(c.s) + "</span></a>"; }).join("") + "</div>");
      else if (typeof m.show === "string") out.push('<div class="bm-me"><div class="bm me">' + (m.fileName ? '<div class="bm-file">' + icon("note") + esc(m.fileName) + "</div>" : "") + (m.show ? esc(m.show).replace(/\n/g, "<br>") : "") + '</div><span class="avatar sm" aria-hidden="true">' + avatarInner() + "</span></div>");
    } else {
      var txt = (m.content || []).filter(function (b) { return b.type === "text" && b.text; }).map(function (b) { return b.text; }).join("\n\n");
      if (txt) out.push('<div class="bm ai md' + (m.local ? " sys" : "") + '">' + mdLite(txt) + "</div>");
    }
  });
  if (Chat.busy) out.push('<div class="bm ai typing"><i></i><i></i><i></i></div>');
  else if (Chat.msgs.length && Chat.msgs[Chat.msgs.length - 1].role === "assistant" && !Chat.msgs[Chat.msgs.length - 1].local)
    out.push('<div class="bit-next">' + [["fu_quiz", "check"], ["fu_cards", "boxes"], ["fu_diagram", "workflow"], ["fu_simple", "sparkle"]].map(function (k) {
      return '<button data-action="bit-do" data-t="' + esc(T(k[0] + "_t")) + '">' + icon(k[1]) + esc(T(k[0])) + "</button>"; }).join("") + "</div>");
  return out.join("");
}

function drawChat() {
  var p = $("#bitPanel"); if (!p || !Chat.open) return;
  var log = $("#bitLog", p);
  var hasMsgs = Chat.msgs.some(function (m) { return typeof m.show === "string" || m.role === "assistant"; });
  log.innerHTML = hasMsgs || Chat.busy ? chatHTML() : '<div class="bit-hello">' + botSVG("happy") + "<b>" + T("bit_hi", { n: firstName() ? ", " + esc(firstName()) : "" }) + "</b><p>" + T("bit_intro") + '</p><div class="bit-sugg">' +
    ["bit_s1", "bit_s2", "bit_s3", "bit_s4"].map(function (k) { return '<button data-action="bit-sugg" data-t="' + esc(T(k)) + '">' + esc(T(k)) + "</button>"; }).join("") + "</div></div>";
  log.scrollTop = log.scrollHeight;
  var fc = $("#bitFile", p); fc.classList.toggle("hidden", !Chat.file); if (Chat.file) fc.innerHTML = '<div class="bf-name">' + icon("note") + "<span>" + esc(Chat.file.name) + "</span><button data-action=\"bit-unfile\">" + icon("x") + '</button></div><div class="bf-chips">' +
    [["bit_do_study", "note"], ["bit_do_cards", "boxes"], ["bit_do_tasks", "check"]].map(function (k) { return '<button data-action="bit-do" data-t="' + esc(T(k[0] + "_t")) + '">' + icon(k[1]) + esc(T(k[0])) + "</button>"; }).join("") + "</div>";
  $("#bitSend", p).disabled = Chat.busy;
  var who = $("#bitWho", p); if (who) who.textContent = T("bit_free");
}

function toggleChat(force) {
  Chat.open = force === undefined ? !Chat.open : force;
  var p = $("#bitPanel");
  if (!p) {
    p = document.createElement("div"); p.id = "bitPanel"; p.className = "bitpanel hidden";
    p.innerHTML = '<div class="bit-head">' + '<span class="bit-av">' + botSVG("idle") + '</span><div><b>Bit</b><span id="bitWho" class="bit-who"></span></div><span class="spacer"></span>' +
      '<button class="btn ghost small icon-only" data-action="bit-clear" title="' + T("bit_clear") + '">' + icon("trash") + '</button><button class="btn ghost small icon-only" data-action="bit-close">' + icon("x") + "</button></div>" +
      '<div class="bit-log" id="bitLog"></div><div class="bit-file hidden" id="bitFile"></div>' +
      '<form class="bit-input" id="bitForm"><label class="btn ghost icon-only" title="PDF / .txt / .md">' + icon("clip") + '<input type="file" id="bitAttach" accept=".pdf,.txt,.md,.csv,application/pdf,text/*" hidden></label>' +
      '<textarea id="bitText" rows="1" placeholder="' + T("bit_ph") + '"></textarea><button class="btn primary icon-only" id="bitSend" type="submit">' + icon("arrow") + "</button></form>";
    document.body.appendChild(p);
  }
  p.classList.toggle("hidden", !Chat.open);
  document.body.classList.toggle("bit-open", Chat.open);
  if (Chat.open) { drawChat(); setTimeout(function () { var t = $("#bitText"); if (t && window.innerWidth > 900) t.focus(); }, 50); }
}

function bindBitEvents() {
  document.addEventListener("submit", function (e) { if (e.target.id === "bitForm") { e.preventDefault(); var t = $("#bitText"); var v = t.value; t.value = ""; t.style.height = ""; bitSend(v); } });
  document.addEventListener("keydown", function (e) { if (e.target.id === "bitText" && e.key === "Enter" && !e.shiftKey) { e.preventDefault(); $("#bitForm").requestSubmit ? $("#bitForm").requestSubmit() : $("#bitSend").click(); } });
  document.addEventListener("input", function (e) { if (e.target.id === "bitText") { e.target.style.height = "auto"; e.target.style.height = Math.min(e.target.scrollHeight, 160) + "px"; } });
  document.addEventListener("change", function (e) {
    if (e.target.id !== "bitAttach" || !e.target.files[0]) return;
    var file = e.target.files[0]; e.target.value = "";
    if (file.size > 15 * 1024 * 1024) { toast(T("bit_err_long")); return; }
    toast(T("bit_reading"));
    readFile(file).then(function (txt) { txt = String(txt || "").trim(); if (!txt) { toast(T("bit_no_text"), 3500); return; } var lim = 14000; if (txt.length > lim) toast(T("bit_cut"), 4000); Chat.file = { name: file.name, text: txt.slice(0, lim) }; drawChat(); }).catch(function () { toast(T("bit_no_text"), 3500); });
  });
}

const actions = {
  "bit": function (el, id, e) {
    toggleChat();
  },
  "bit-close": function (el, id, e) {
    toggleChat(false);
  },
  "bit-sugg": function (el, id, e) {
    $("#bitText").value = el.getAttribute("data-t"); $("#bitText").focus();
  },
  "bit-unfile": function (el, id, e) {
    Chat.file = null; drawChat();
  },
  "bit-do": function (el, id, e) {
    $("#bitText").value = el.getAttribute("data-t"); $("#bitForm").requestSubmit ? $("#bitForm").requestSubmit() : $("#bitSend").click();
  },
  "bit-clear": function (el, id, e) {
    if (confirmed(el, T("bit_clear_q"), T("bit_new"), false, "plus")) { Chat.msgs = []; chatSave(); drawChat(); }
  },
  "ask-bit-note": function (el, id, e) {
    var n = Store.get(Shell.command("library.current")); if (!n) return;
    toggleChat(true); Chat.file = { name: (n.data.title || T("untitled")) + ".md", text: n.data.body || "" }; drawChat();
  },
};

bindBitEvents();

Shell.provide("bit.toggle", toggleChat);

const BitFeature = { actions, synced: chatSynced };

export { BitFeature };
