/* Small UI helpers: toast, modal and the in-app confirm dialog. Exposes window.UI. */
(function () {
  "use strict";
  function $(s, r) { return (r || document).querySelector(s); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
    function toast(msg, ms) {
      var t = $("#toast"); t.textContent = msg; t.classList.remove("hidden");
      clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.add("hidden"); }, ms || 2600);
    }
    function openModal(html) { $("#modalCard").innerHTML = html; $("#modal").classList.remove("hidden"); var f = $("#modalCard input"); if (f && window.innerWidth > 900) f.focus(); }
    function closeModal() { $("#modal").classList.add("hidden"); $("#modalCard").innerHTML = ""; }
    function closeModal() { $("#modal").classList.add("hidden"); $("#modalCard").innerHTML = ""; }
    // In-app confirmation instead of the browser's native dialog. The first click on an action opens
    function confirmed(el, msg, okLabel, danger, ic) {
      if (el && el.getAttribute("data-ok") === "1") { el.removeAttribute("data-ok"); return true; }
      var box = document.createElement("div"); box.className = "dlg"; box.setAttribute("role", "alertdialog"); box.setAttribute("aria-modal", "true");
      box.innerHTML = '<div class="dlg-card"><span class="dlg-ic' + (danger ? " bad" : "") + '">' + ICONS.icon(ic || (danger ? "trash" : "logout")) + '</span><p class="dlg-msg"></p>' +
        '<div class="dlg-foot"><button class="btn" data-dlg="no">' + esc(T("cancel")) + '</button><button class="btn ' + (danger ? "danger-solid" : "primary") + '" data-dlg="yes">' + esc(okLabel || T("delete")) + "</button></div></div>";
      $(".dlg-msg", box).textContent = msg;
      function done(yes) {
        document.removeEventListener("keydown", key, true); box.classList.add("out"); setTimeout(function () { box.remove(); }, 140);
        if (yes && el && document.body.contains(el)) { el.setAttribute("data-ok", "1"); el.click(); }
      }
      function key(e) { if (e.key === "Escape") { e.stopPropagation(); done(false); } else if (e.key === "Enter") { e.preventDefault(); done(true); } }
      box.addEventListener("click", function (e) { var b = e.target.closest("[data-dlg]"); if (b) done(b.getAttribute("data-dlg") === "yes"); else if (e.target === box) done(false); });
      document.addEventListener("keydown", key, true);
      document.body.appendChild(box); setTimeout(function () { var y = $('[data-dlg="yes"]', box); if (y) y.focus(); }, 30);
      return false;
    }
  window.UI = { toast: toast, openModal: openModal, closeModal: closeModal, confirmed: confirmed };
})();
