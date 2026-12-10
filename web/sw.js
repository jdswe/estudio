// Guarda la app para que funcione sin internet. Cambia VERSION al publicar cambios.
var VERSION = "estudio-v6.69";
var FILES = ["./", "index.html", "src/styles/app.css", "src/core/config.js", "src/core/i18n.js", "src/core/util.js", "src/core/store.js", "src/core/queries.js", "src/core/sync.js", "src/core/timer.js", "src/shared/ui/ui.js", "src/shared/ui/icons.js", "src/shared/ui/md.js", "src/shared/ui/sound.js", "src/shared/ui/bit.js", "src/shared/ui/scene.js", "src/shared/ui/theme.js", "src/shared/ui/dom.js", "src/shared/ui/shell.js", "src/shared/ui/components.js", "src/shared/ui/avatar.js", "src/features/tasks/tasks.js", "src/features/calendar/calendar.js", "src/features/habits/habits.js", "src/features/home/home.js", "src/features/focus/focus.js", "src/features/settings/settings.js", "src/features/projects/projects.js", "src/features/library/library.js", "src/features/library/notebook.js", "src/features/library/diagrams.js", "src/features/library/diagram-editor.js", "src/features/bit/chat.js", "src/features/bit/tools.js", "src/features/search/search.js", "src/features/auth/auth.js", "src/features/music/feature.js", "src/features/music/lofi.js", "src/features/music/music.js", "src/features/music/spotify.js", "src/features/focus/clock.js", "src/core/ics.js", "src/core/diagrams.js", "src/core/flowchart.js", "src/core/sequence.js", "src/core/er.js", "src/core/classdiagram.js", "src/app/main.js", "src/app/chrome.js", "src/app/reminders.js", "src/features/library/board.html", "privacy.html", "terms.html", "src/pages/legal/legal.css", "src/pages/legal/legal.js", "assets/fonts/geist.woff2", "assets/fonts/geist-mono.woff2", "manifest.webmanifest", "assets/icons/icon-192.png", "assets/icons/icon-512.png", "assets/icons/apple-touch-icon.png"];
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
// Reminders sent by the server while Estudio is closed (#41). The text comes from the
// user's own items, so it is shown as plain notification text, never as HTML.
self.addEventListener("push", function (e) {
  var d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { d = {}; }
  var url = /^\.\/#[a-z]+$/.test(d.url || "") ? d.url : "./";
  e.waitUntil(self.registration.showNotification(String(d.title || "Estudio").slice(0, 120), {
    body: String(d.body || "").slice(0, 200), tag: String(d.tag || "estudio").slice(0, 200),
    icon: "assets/icons/icon-192.png", badge: "assets/icons/icon-192.png", data: { url: url }
  }));
});
self.addEventListener("notificationclick", function (e) {
  e.notification.close();
  var url = (e.notification.data && e.notification.data.url) || "./";
  e.waitUntil(self.clients.matchAll({ type: "window" }).then(function (cs) {
    if (!cs.length) return self.clients.openWindow(url);
    return cs[0].focus().then(function (c) { if (url !== "./" && c && "navigate" in c) return c.navigate(url); });
  }));
});
