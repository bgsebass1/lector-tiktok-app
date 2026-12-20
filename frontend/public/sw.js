/**
 * Service worker de Pliego.
 *
 * Estrategias:
 *   - Navegaciones (HTML)      -> network-first con fallback al shell cacheado (offline).
 *   - /api/*                   -> solo red para respetar el cierre de sesión.
 *   - Carátulas de Open Library-> stale-while-revalidate separando modo CORS (Canvas)
 *                                 del modo no-cors (<img>), evitando respuestas opacas en Canvas.
 *   - Resto de assets propios  -> cache-first.
 */
const VERSION = "pliego-v4";
const STATIC = `static-${VERSION}`;
const COVERS = `covers-${VERSION}`;
const COVERS_CORS = `covers-cors-${VERSION}`;

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => !k.endsWith(VERSION)).map((k) => caches.delete(k)));
      await self.clients.claim();
    })()
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);

  if (url.pathname.startsWith("/api/") || request.headers.has("Authorization")) return;
  if (request.mode === "navigate") {
    event.respondWith(navigationHandler(request));
    return;
  }
  if (url.hostname.includes("openlibrary.org")) {
    const bucket = request.mode === "cors" ? COVERS_CORS : COVERS;
    event.respondWith(staleWhileRevalidate(request, bucket));
    return;
  }
  if (url.origin === self.location.origin) {
    event.respondWith(cacheFirst(request, STATIC));
    return;
  }
});

async function navigationHandler(request) {
  const cache = await caches.open(STATIC);
  try {
    const res = await fetch(request);
    cache.put("/index.html", res.clone());
    return res;
  } catch (e) {
    return (await cache.match("/index.html")) || (await cache.match("/")) || Response.error();
  }
}

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  if (cached) return cached;
  const res = await fetch(request);
  if (res.ok) cache.put(request, res.clone());
  return res;
}

async function staleWhileRevalidate(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  const network = fetch(request)
    .then((res) => {
      if (res.ok) cache.put(request, res.clone());
      return res;
    })
    .catch(() => cached);
  return cached || network;
}
