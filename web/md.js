/* Markdown renderer used by the notes preview and the Bit answers. Exposes window.MD. */
(function () {
  "use strict";
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
    function mdInline(x) {
      x = esc(x);
      return x.replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/__(.+?)__/g, "<b>$1</b>").replace(/(^|[^*])\*([^*\s][^*]*)\*/g, "$1<i>$2</i>")
        .replace(/==(.+?)==/g, "<mark>$1</mark>").replace(/~~(.+?)~~/g, "<s>$1</s>").replace(/\[([^\]]+)\]\(((?:https?|mailto):[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
        .replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g, '$1<a href="$2" target="_blank" rel="noopener">$2</a>');
    }
    function mdLite(src) {
      var lines = String(src || "").replace(/\r/g, "").split("\n"), out = [], i = 0, list = null, inline = mdInline;
      function closeList() { if (list) { out.push("</" + list + ">"); list = null; } }
      function cells(r) { r = r.trim().replace(/^\|/, "").replace(/\|$/, ""); return r.split("|").map(function (c) { return c.trim(); }); }
      function isSep(r) { return /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(r); }
      while (i < lines.length) {
        var ln = lines[i], m;
        if (/^\s*```/.test(ln)) {
          closeList(); var lang = ln.trim().slice(3).trim(), code = []; i++;
          while (i < lines.length && !/^\s*```/.test(lines[i])) code.push(lines[i++]);
          out.push('<pre data-lang="' + esc(lang) + '"><code>' + esc(code.join("\n")) + "</code></pre>"); i++; continue;
        }
        if (ln.indexOf("|") >= 0 && i + 1 < lines.length && isSep(lines[i + 1])) {
          closeList(); var head = cells(ln), al = cells(lines[i + 1]).map(function (c) { return /^:-+:$/.test(c) ? "center" : /-:$/.test(c) ? "right" : ""; });
          var th = head.map(function (c, k) { return "<th" + (al[k] ? ' style="text-align:' + al[k] + '"' : "") + ">" + inline(c) + "</th>"; }).join(""); i += 2; var trs = "";
          while (i < lines.length && lines[i].indexOf("|") >= 0 && lines[i].trim()) {
            var cs = cells(lines[i]); while (cs.length < head.length) cs.push("");
            trs += "<tr>" + cs.slice(0, head.length).map(function (c, k) { return "<td" + (al[k] ? ' style="text-align:' + al[k] + '"' : "") + ">" + inline(c) + "</td>"; }).join("") + "</tr>"; i++;
          }
          out.push('<div class="tbl"><table><thead><tr>' + th + "</tr></thead><tbody>" + trs + "</tbody></table></div>"); continue;
        }
        if ((m = ln.match(/^\s*(?:Q|P):\s*(.+)$/)) && i + 1 < lines.length && /^\s*(?:A|R):\s*/.test(lines[i + 1])) {
          closeList(); var ans = [lines[i + 1].replace(/^\s*(?:A|R):\s*/, "")]; i += 2;
          while (i < lines.length && lines[i].trim() !== "" && !/^\s*(?:Q|P):/.test(lines[i]) && !/^#/.test(lines[i])) ans.push(lines[i++]);
          out.push('<div class="fc" data-action="fc-flip"><div class="fc-q">' + inline(m[1]) + '</div><div class="fc-a">' + ans.map(inline).join("<br>") + '</div><span class="fc-hint">' + T("fc_tap") + "</span></div>"); continue;
        }
        if ((m = ln.match(/^(\s*)[-*+] \[( |x|X)\] (.*)$/))) { if (list !== "ul") { closeList(); out.push("<ul>"); list = "ul"; } out.push('<li class="todo' + (m[2] !== " " ? " ok" : "") + '" style="--in:' + Math.floor(m[1].length / 2) + '" data-action="md-check" data-ln="' + i + '">' + inline(m[3]) + "</li>"); i++; continue; }
        if ((m = ln.match(/^(\s*)[-*+] (.*)$/))) { if (list !== "ul") { closeList(); out.push("<ul>"); list = "ul"; } out.push('<li style="--in:' + Math.floor(m[1].length / 2) + '">' + inline(m[2]) + "</li>"); i++; continue; }
        if ((m = ln.match(/^(\s*)(\d+)[.)] (.*)$/))) { if (list !== "ol") { closeList(); out.push('<ol start="' + m[2] + '">'); list = "ol"; } out.push('<li style="--in:' + Math.floor(m[1].length / 2) + '">' + inline(m[3]) + "</li>"); i++; continue; }
        closeList();
        if ((m = ln.match(/^\s*>\s?\[!(\w+)\]\s*(.*)$/))) {
          var kind = m[1].toLowerCase(), body = m[2] ? [m[2]] : []; i++;
          while (i < lines.length && /^\s*>/.test(lines[i])) body.push(lines[i++].replace(/^\s*>\s?/, ""));
          var ck = { note: "info", info: "info", tip: "tip", important: "tip", warning: "warn", caution: "warn", danger: "warn" }[kind] || "info";
          out.push('<div class="callout ' + ck + '"><b>' + esc(m[1].charAt(0).toUpperCase() + m[1].slice(1).toLowerCase()) + "</b>" + mdLite(body.join("\n")) + "</div>"); continue;
        }
        if (/^\s*>/.test(ln)) { var q = []; while (i < lines.length && /^\s*>/.test(lines[i])) q.push(lines[i++].replace(/^\s*>\s?/, "")); out.push("<blockquote>" + mdLite(q.join("\n")) + "</blockquote>"); continue; }
        if ((m = ln.match(/^(#{1,6})\s+(.*)$/))) { var lv = Math.min(m[1].length, 5); out.push("<h" + lv + ">" + inline(m[2].replace(/\s*#+\s*$/, "")) + "</h" + lv + ">"); }
        else if (/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(ln)) out.push("<hr>");
        else if (ln.trim() === "") out.push('<div class="gap"></div>');
        else out.push("<p>" + inline(ln) + "</p>");
        i++;
      }
      closeList();
      return out.join("").replace(/(<div class="gap"><\/div>){2,}/g, '<div class="gap"></div>');
    }
    function titleKey(value) {
      return String(value || "").replace(/\.md$/i, "").trim().replace(/\s+/g, " ").toLowerCase();
    }
    // The title lives in the file name; drop a first heading that only repeats it.
    function stripTitle(body, title) {
      var ls = String(body || "").replace(/\r/g, "").split("\n"), k = 0; while (k < ls.length && !ls[k].trim()) k++;
      var m = ls[k] && ls[k].match(/^\s{0,3}#{1,2}\s+(.+?)(?:\s+#+)?\s*$/);
      if (m && title && titleKey(m[1]) === titleKey(title)) {
        ls.splice(0, k + 1);
        while (ls.length && !ls[0].trim()) ls.shift();
      }
      return ls.join("\n");
    }
    function mdNote(body, title) { return mdLite(stripTitle(body, title)); }
  window.MD = { inline: mdInline, lite: mdLite, note: mdNote, stripTitle: stripTitle };
})();
