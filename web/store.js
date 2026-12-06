/* Local-first data store: items, pending changes, settings and their defaults.
   Everything is kept in localStorage; sync lives in app.js and is triggered on writes.
   Exposes window.Store, window.S, window.setS and window.DEFAULTS. */
(function () {
  "use strict";
  var LS = window.localStorage;

  function uid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    var b = new Uint8Array(16); crypto.getRandomValues(b); b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
    var h = Array.prototype.map.call(b, function (x) { return (x + 256).toString(16).slice(1); }).join("");
    return h.slice(0, 8) + "-" + h.slice(8, 12) + "-" + h.slice(12, 16) + "-" + h.slice(16, 20) + "-" + h.slice(20);
  }

  var Store = {
    items: JSON.parse(LS.getItem("es.items") || "{}"),
    dirty: JSON.parse(LS.getItem("es.dirty") || "{}"),
    save: function () { LS.setItem("es.items", JSON.stringify(this.items)); LS.setItem("es.dirty", JSON.stringify(this.dirty)); },
    list: function (kind) { var out = [], it = this.items; Object.keys(it).forEach(function (k) { if (it[k].kind === kind && !it[k].deleted) out.push(it[k]); }); return out; },
    get: function (id) { var x = this.items[id]; return x && !x.deleted ? x : null; },
    put: function (kind, data, id) {
      id = id || uid();
      this.items[id] = { id: id, kind: kind, data: data, deleted: false, updated_at: new Date().toISOString() };
      this.dirty[id] = 1; this.save(); window.Sync.soon(); return this.items[id];
    },
    patch: function (id, ch) { var x = this.items[id]; if (!x) return; return this.put(x.kind, Object.assign({}, x.data, ch), id); },
    remove: function (id) { var x = this.items[id]; if (!x) return; x.deleted = true; x.updated_at = new Date().toISOString(); this.dirty[id] = 1; this.save(); window.Sync.soon(); },
    clear: function () { this.items = {}; this.dirty = {}; this.save(); LS.removeItem("es.lastPull"); LS.removeItem("es.timer"); LS.removeItem("es.notified"); }
  };

  var SETTINGS_ID = "00000000-0000-4000-8000-000000000001";
  var DEFAULTS = { focus: 25, short: 5, long: 15, longEvery: 4, autoBreak: true, remindClass: 10, remindTask: 60, name: "", sound: true, goal: 8,
    scene: "auto", petals: true, aodStyle: "paisaje", quotes: true, dayFrom: 7, dayTo: 23 };
  function S() { var x = Store.get(SETTINGS_ID); return Object.assign({}, DEFAULTS, x ? x.data : {}); }
  function setS(ch) { Store.put("setting", Object.assign(S(), ch), SETTINGS_ID); }

  window.Store = Store;
  window.S = S;
  window.setS = setS;
  window.DEFAULTS = DEFAULTS;
})();
