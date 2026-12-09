/* Shared view building blocks: page and card headers, tips, empty states, form footers and pickers.
   They return HTML strings; user text must already be escaped by the caller. */
import { $$, LS } from "./dom.js";
import { ICONS } from "./icons.js";
import { Q } from "../../core/queries.js";
import { T } from "../../core/i18n.js";
import { U } from "../../core/util.js";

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

export { cardHead, emptyBox, foot, pageHead, pickSeg, rangeLabel, subjColor, swatches, taskRow, tip };
