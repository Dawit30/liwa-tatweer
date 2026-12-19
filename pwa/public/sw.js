/* Hayyak service worker: caches the app shell and pages so the app works on weak or no connection.
 * Registered only in production builds (components/AppShell.tsx).
 *
 * Strategy
 * - Install: precache every page listed by /precache-manifest, plus the JS/CSS each page references.
 * - /_next/static/* (hashed, immutable): cache first.
 * - Page navigations and RSC payloads: network first, fall back to the cache, then to /offline.
 * - Other same-origin GETs (icons, manifest): stale-while-revalidate.
 */

const VERSION = "liwa-v7";
const PAGES = `${VERSION}-pages`;
const STATIC = `${VERSION}-static`;
const RSC = `${VERSION}-rsc`;
const ASSETS_RE = /\/_next\/static\/[^"'\s)\\]+/g;

async function precache() {
  const res = await fetch("/precache-manifest", { cache: "no-store" });
  const { pages = [], assets = [] } = await res.json();
  const pageCache = await caches.open(PAGES);
  const staticCache = await caches.open(STATIC);
  const statics = new Set();

  await Promise.all(
    pages.map(async (url) => {
      try {
        const r = await fetch(url, { cache: "no-store", credentials: "same-origin" });
        // A redirect means the page needs a session we don't have yet (proxy.ts): don't store the target under this URL.
        if (r.redirected || (!r.ok && r.status !== 404)) return;
        const html = await r.clone().text();
        for (const m of html.matchAll(ASSETS_RE)) statics.add(m[0]);
        await pageCache.put(url, r);
      } catch {
        /* skip pages that fail; they'll be cached when visited */
      }
    }),
  );

  await Promise.all(
    [...statics, ...assets].map((url) =>
      staticCache.add(new Request(url, { credentials: "same-origin" })).catch(() => undefined),
    ),
  );
}

self.addEventListener("install", (event) => {
  event.waitUntil(precache().catch(() => undefined).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k)));
      await self.clients.claim();
    })(),
  );
});

const isRsc = (req, url) => req.headers.get("RSC") === "1" || url.searchParams.has("_rsc");

/** Strip Next's cache-busting param so one cached RSC payload serves later requests. */
function rscKey(req) {
  const u = new URL(req.url);
  u.searchParams.delete("_rsc");
  // Prefetch and full payloads differ, so keep them apart.
  const kind = [req.headers.get("Next-Router-Prefetch"), req.headers.get("Next-Router-Segment-Prefetch")].filter(Boolean).join("|") || "full";
  return `${u.pathname}${u.search}${u.search ? "&" : "?"}__rsc=${encodeURIComponent(kind)}`;
}

async function networkFirstPage(req) {
  const cache = await caches.open(PAGES);
  const url = new URL(req.url);
  try {
    const res = await fetch(req);
    // Auth callbacks are one-time links; redirects are session-dependent. Neither belongs in the cache.
    if (res.ok && !res.redirected && !url.pathname.startsWith("/auth/")) cache.put(url.pathname, res.clone());
    return res;
  } catch {
    // Pages are stored by path, so /farms?filter=honey is answered by the saved /farms.
    const hit = await cache.match(url.pathname);
    if (hit) return hit;
    // Order pages read the order id from the address, so any saved order page will do.
    if (url.pathname.startsWith("/orders/")) {
      const shell = await cache.match("/orders/offline-shell");
      if (shell) return shell;
    }
    return (await cache.match("/offline")) || new Response("You're offline", { status: 503, headers: { "Content-Type": "text/plain" } });
  }
}

async function networkFirstRsc(req) {
  const cache = await caches.open(RSC);
  const key = rscKey(req);
  try {
    const res = await fetch(req);
    if (res.ok) cache.put(key, res.clone());
    return res;
  } catch {
    const hit = await cache.match(key);
    // With no cached payload, fail so the Next router falls back to a full page load,
    // which the navigation handler above can answer from the cache.
    return hit || Response.error();
  }
}

async function cacheFirst(req) {
  const cache = await caches.open(STATIC);
  const hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) cache.put(req, res.clone());
  return res;
}

async function staleWhileRevalidate(req) {
  const cache = await caches.open(STATIC);
  const hit = await cache.match(req);
  const update = fetch(req)
    .then((res) => {
      if (res.ok) cache.put(req, res.clone());
      return res;
    })
    .catch(() => undefined);
  return hit || (await update) || Response.error();
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname === "/sw.js") return;

  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(cacheFirst(req));
  } else if (isRsc(req, url)) {
    event.respondWith(networkFirstRsc(req));
  } else if (req.mode === "navigate") {
    event.respondWith(networkFirstPage(req));
  } else if (!url.pathname.startsWith("/_next/")) {
    event.respondWith(staleWhileRevalidate(req));
  }
});
