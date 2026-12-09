/* Shared view building blocks: page and card headers, tips, empty states, form footers and pickers.
   They return HTML strings; user text must already be escaped by the caller. */
import { T } from "../../core/i18n.js";
import { Q } from "../../core/queries.js";
import { U } from "../../core/util.js";
import { $$, LS } from "./dom.js";
import { ICONS } from "./icons.js";

const COLORS = U.COLORS;
const fmt = U.fmt;
const icon = ICONS.icon;

// Page title, subtitle and actions at the top of every view.
function pageHead(title, sub, actions) {
  return '<div class="page-head"><div><h1>' + title + "</h1>" + (sub ? "<p>" + sub + "</p>" : "") + "</div>" + (actions ? '<div class="actions">' + actions + "</div>" : "") + "</div>";
}

function cardHead(title, extra) { return '<div class="card-head"><h3>' + title + '</h3><span class="spacer"></span>' + (extra || "") + "</div>"; }

// Inline tip with an icon; onboarding tips can be dismissed and stay dismissed.
function tip(ic, txt, key) {
  if (key && LS.getItem("es.tip." + key)) return "";
  return '<div class="tip">' + icon(ic) + "<span>" + txt + "</span>" + (key ? '<button data-action="tip-x" data-k="' + key + '" aria-label="' + T("close") + '">' + icon("x") + "</button>" : "") + "</div>";
}

// Empty state: icon in a soft badge, a line of text and an optional button [href, label].
function emptyBox(ic, txt, cta) { return '<div class="empty"><span class="empty-ic">' + icon(ic) + '</span><p>' + txt + "</p>" + (cta ? '<a class="btn small" href="' + cta[0] + '">' + icon("plus") + cta[1] + "</a>" : "") + "</div>"; }

// "3 Mar – 9 Mar"
function rangeLabel(a, b) { return fmt(a, { day: "numeric", month: "short" }) + " – " + fmt(b, { day: "numeric", month: "short" }); }

// Modal footer: delete (when editing), extra buttons, cancel and save.
function foot(delAction, id, extra, saveAction) {
  return '<div class="modal-foot">' + (id ? '<button class="btn ghost danger" data-action="' + delAction + '" data-id="' + id + '">' + T("delete") + "</button>" : "") +
    '<span class="spacer"></span>' + (extra || "") + '<button class="btn ghost" data-action="close">' + T("cancel") + '</button><button class="btn primary" data-action="' + saveAction + '" data-id="' + (id || "") + '">' + T("save") + "</button></div>";
}

// Color picker row for forms.
function swatches(id, cur) { return '<div class="swatches" id="' + id + '" data-color="' + cur + '">' + COLORS.map(function (col) { return '<button type="button" class="' + (col === cur ? "on" : "") + '" style="background:' + col + '" data-action="color" data-c="' + col + '"></button>'; }).join("") + "</div>"; }

// Segmented control: marks the clicked button as the selected one.
function pickSeg(el) { $$("button", el.parentNode).forEach(function (b) { b.classList.toggle("on", b === el); }); }

const classes = Q.classes;
const dkey = U.dkey;
const esc = U.esc;
const relDay = U.relDay;
const taskDueMs = Q.taskDueMs;

function subjColor(s) {
  if (!s) return "var(--text-3)";
  var c = classes().filter(function (x) { return x.data.name === s; })[0]; if (c) return c.data.color;
  var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return COLORS[h % COLORS.length];
}

function taskRow(t) {
  var d = t.data, cls = d.done ? "done" : "", due = taskDueMs(t), pr = d.prio || 2;
  if (!d.done && due < Date.now()) cls += " late"; else if (!d.done && d.due === dkey()) cls += " today";
  var when = d.due ? relDay(d.due) + (d.time ? " · " + d.time : "") : T("no_date");
  return '<div class="item ' + cls + '"><button class="check ' + (d.done ? "on" : "") + '" data-action="toggle-task" data-id="' + t.id + '" aria-label="done">' + icon("check") + "</button>" +
    '<div class="grow" data-action="edit-task" data-id="' + t.id + '"><div class="t">' + esc(d.title) + "</div>" +
    '<div class="s"><span class="badge prio-' + pr + '">' + T(pr === 3 ? "high" : pr === 1 ? "low" : "medium") + '</span><span class="due">' + esc(when) + "</span>" +
    (d.subject ? '<span class="sub"><i class="dot" style="background:' + subjColor(d.subject) + '"></i>' + esc(d.subject) + "</span>" : "") + (d.points ? "<span>" + d.points + " " + T("pts") + "</span>" : "") + "</div></div>" +
    '<div class="acts">' + (d.url ? '<a class="btn ghost small icon-only" href="' + esc(d.url) + '" target="_blank" rel="noopener" title="' + T("open_canvas") + '">' + icon("link") + "</a>" : "") +
    (d.done ? "" : '<button class="btn ghost small icon-only" data-action="focus-task" data-id="' + t.id + '" title="' + T("pomo_with") + '">' + icon("focus") + "</button>") + "</div></div>";
}

function providerMark(p) {
  return p === "google"
    ? '<svg class="provider-mark" viewBox="0 0 48 48" aria-hidden="true"><path fill="#4285F4" d="M43.6 24.5c0-1.6-.1-3.1-.4-4.6H24v8.7h11a9.4 9.4 0 0 1-4.1 6.2v5.1h6.6c3.9-3.6 6.1-9 6.1-15.4Z"/><path fill="#34A853" d="M24 44c5.4 0 10-1.8 13.4-5l-6.6-5.1c-1.8 1.2-4.1 1.9-6.8 1.9-5.2 0-9.6-3.5-11.2-8.2H6v5.3C9.4 39.4 16.2 44 24 44Z"/><path fill="#FBBC05" d="M12.8 26.6c-.4-1.2-.7-2.6-.7-4s.3-2.8.7-4v-5.3H6.1C4.8 15.9 4 19.1 4 22.6s.8 6.7 2.1 9.3l5.2-4 1.5-1.3Z"/><path fill="#EA4335" d="M24 9.6c2.9 0 5.5 1 7.6 3l5.7-5.7C33.9 3.8 29.4 2 24 2 16.2 2 9.4 6.6 6.1 13.3l6.7 5.3c1.6-4.7 6-9 11.2-9Z"/></svg>'
    : '<svg class="provider-mark github-mark" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 .5C5.65.5.5 5.65.5 12c0 5.1 3.3 9.4 7.9 10.9.58.1.79-.25.79-.56v-2.02c-3.22.7-3.9-1.37-3.9-1.37-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.2 1.77 1.2 1.03 1.76 2.71 1.25 3.37.95.1-.74.4-1.25.73-1.54-2.57-.29-5.28-1.29-5.28-5.73 0-1.27.45-2.3 1.2-3.11-.12-.29-.52-1.47.11-3.06 0 0 .98-.31 3.2 1.19a11.2 11.2 0 0 1 5.82 0c2.22-1.5 3.2-1.19 3.2-1.19.63 1.59.23 2.77.11 3.06.75.81 1.2 1.84 1.2 3.11 0 4.45-2.72 5.44-5.3 5.73.42.36.78 1.06.78 2.14v3.18c0 .31.21.67.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z"/></svg>';
}

export { cardHead, emptyBox, foot, pageHead, pickSeg, providerMark, rangeLabel, subjColor, swatches, taskRow, tip };
