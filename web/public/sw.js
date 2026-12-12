// Network first, cache as fallback, for Crews pages and the static files they need.
// With airplane mode on, a crew page the fan already opened still shows the crew and the meet point.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  const cacheable = e.request.method === "GET" && url.origin === location.origin &&
    (url.pathname.startsWith("/crews") || url.pathname.startsWith("/_next/static") || url.pathname.startsWith("/app/assets") || url.pathname.startsWith("/artists/"));
  if (!cacheable) return;
  e.respondWith(
    fetch(e.request)
      .then(res => {
        if (res.ok) { const copy = res.clone(); caches.open("crews-v1").then(c => c.put(e.request, copy)); }
        return res;
      })
      .catch(() => caches.match(e.request).then(hit => hit || Response.error())),
  );
});
