// Guarda la app para que funcione sin internet. Cambia VERSION al publicar cambios.
var VERSION = "estudio-v6.51";
var FILES = ["./", "index.html", "styles.css", "i18n.js", "app.js", "config.js", "scene.js", "lofi.js", "ui.js", "sound.js", "clock.js", "sync.js", "timer.js", "music.js", "bit.js", "spotify.js", "theme.js", "icons.js", "util.js", "store.js", "queries.js", "md.js", "ics.js", "board.html", "privacy.html", "terms.html", "legal.css", "legal.js", "fonts/geist.woff2", "fonts/geist-mono.woff2", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png"];
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(FILES.map(function (f) { return new Request(f, { cache: "reload" }); })); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== self.location.origin) return; // Supabase va directo a la red
  // Red primero (para recibir actualizaciones), caché si no hay internet.
  e.respondWith(fetch(e.request, { cache: "no-cache" }).then(function (r) {
    var copy = r.clone(); caches.open(VERSION).then(function (c) { c.put(e.request, copy); }); return r;
  }).catch(function () { return caches.match(e.request, { ignoreSearch: true }).then(function (r) { return r || caches.match("index.html"); }); }));
});
self.addEventListener("notificationclick", function (e) {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window" }).then(function (cs) { return cs.length ? cs[0].focus() : self.clients.openWindow("./"); }));
});
