/*
 * Service Worker da UORT TV.
 *
 * - /media/*  e /_next/static/*  e /brand/*: cache primeiro (arquivos imutáveis, com hash no nome).
 * - /api/tv/* e /tv/*: rede primeiro, com a última resposta válida guardada para uso offline.
 * - Recebe a lista de mídias da versão publicada ("precache") e remove mídias antigas que
 *   não pertencem às duas últimas versões, respeitando o limite de armazenamento do aparelho.
 * - Rotas /admin e /api/admin nunca passam pelo cache.
 */
const STATIC_CACHE = "uorttv-static-v1";
const MEDIA_CACHE = "uorttv-media-v1";
const PAGE_CACHE = "uorttv-pages-v1";
const KEEP_VERSIONS = 2;

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keep = [STATIC_CACHE, MEDIA_CACHE, PAGE_CACHE];
      for (const name of await caches.keys()) if (!keep.includes(name)) await caches.delete(name);
      await self.clients.claim();
    })(),
  );
});

function isAdmin(url) {
  return url.pathname.startsWith("/admin") || url.pathname.startsWith("/api/admin") || url.pathname.startsWith("/api/auth");
}

async function cacheFirst(req, cacheName) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(req, { ignoreVary: true });
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok && res.status === 200) cache.put(req, res.clone()).catch(() => {});
  return res;
}

async function networkFirst(req) {
  const cache = await caches.open(PAGE_CACHE);
  try {
    const res = await fetch(req);
    if (res.ok) cache.put(req, res.clone()).catch(() => {});
    return res;
  } catch (err) {
    const hit = await cache.match(req, { ignoreSearch: false });
    if (hit) return hit;
    throw err;
  }
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || isAdmin(url)) return;
  if (req.headers.get("range")) return; // vídeos com Range: deixa o navegador tratar
  if (url.pathname.startsWith("/media/") || url.pathname.startsWith("/brand/")) {
    event.respondWith(cacheFirst(req, MEDIA_CACHE));
  } else if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(cacheFirst(req, STATIC_CACHE));
  } else if (url.pathname.startsWith("/api/tv/") || url.pathname.startsWith("/tv/")) {
    event.respondWith(networkFirst(req));
  }
});

// Registro das versões cujas mídias devem ser mantidas.
const versions = [];

self.addEventListener("message", (event) => {
  const msg = event.data || {};
  if (msg.type !== "precache" || !Array.isArray(msg.urls)) return;
  event.waitUntil(
    (async () => {
      const cache = await caches.open(MEDIA_CACHE);
      const urls = msg.urls.filter((u) => typeof u === "string" && (u.startsWith("/media/") || u.startsWith("/brand/")));
      const existing = versions.findIndex((v) => v.id === msg.version);
      if (existing >= 0) versions.splice(existing, 1);
      versions.unshift({ id: msg.version, urls });
      versions.length = Math.min(versions.length, KEEP_VERSIONS);
      for (const u of urls) {
        try {
          if (!(await cache.match(u))) {
            const res = await fetch(u);
            if (res.ok) await cache.put(u, res);
          }
        } catch (e) {
          /* sem conexão ou sem espaço: tenta de novo na próxima versão */
        }
      }
      // Limpeza: remove mídias que não pertencem às versões mantidas.
      const keep = new Set(versions.flatMap((v) => v.urls));
      for (const req of await cache.keys()) {
        const p = new URL(req.url).pathname;
        if (p.startsWith("/media/") && !keep.has(p)) await cache.delete(req);
      }
    })(),
  );
});
