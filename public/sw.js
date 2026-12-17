// MSVA service worker. It caches nothing but one page: when a student opens or reloads the portal with no
// connection, they see a clear "you are offline" page (their work is kept on the device) instead of a browser error.
// Everything else always goes to the network, so classes and results are never stale.
const OFFLINE = "/offline.html";
const CACHE = "msva-offline-v1";

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.add(OFFLINE)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});
self.addEventListener("fetch", (e) => {
  if (e.request.mode !== "navigate") return;
  e.respondWith(fetch(e.request).catch(() => caches.match(OFFLINE).then((r) => r || Response.error())));
});
