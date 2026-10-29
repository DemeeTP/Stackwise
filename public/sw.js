// Built from dev/v2/sw.js by build_v2.py. Do not edit: rebuild instead.
// Stackwise service worker (v182). Built into public/sw.js by build_v2.py, which fills in VERSION and PRECACHE.
// Rules, in order of importance:
//  1. Never serve an old site to someone who is online: pages always come from the network first.
//  2. Never touch accounts or data: /api and /auth (and other sites) go straight to the network, untouched.
//  3. Offline, fall back to the copy saved at install time, so the app, its cheat sheets and the Docs still open.
// Files under /assets/ are named after their content, so a saved copy of one can never be out of date.
// To switch the worker off for everyone, set DP_SW_ON = false in v2/js/41_pwa.js and deploy.
const VERSION = "4c7e592328f6";
const PRECACHE = ["/", "/bookmarks.json", "/edits.json", "/favicon.svg", "/manifest.webmanifest", "/icons/icon-192.png", "/assets/docs.ce9af84ebc76.json", "/assets/linux.3a56c116107f.json"];
const SHELL = 'sw-shell-' + VERSION;
const ASSETS = 'sw-assets';

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(SHELL)
      .then((c) => c.addAll(PRECACHE.filter((u) => !u.startsWith('/assets/')).map((u) => new Request(u, { cache: 'reload' }))))
      .then(() => caches.open(ASSETS))
      .then((c) => Promise.all(PRECACHE.filter((u) => u.startsWith('/assets/')).map((u) => c.match(u).then((hit) => hit || c.add(u)))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  const keepAssets = new Set(PRECACHE.filter((u) => u.startsWith('/assets/')));
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('sw-shell-') && k !== SHELL) await caches.delete(k);
    // drop old versions of content-named files nobody needs any more (an old Docs file, say)
    const assets = await caches.open(ASSETS);
    for (const req of await assets.keys()) if (!keepAssets.has(new URL(req.url).pathname)) await assets.delete(req);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (/^\/(api|auth)(\/|$)/.test(url.pathname) || url.pathname === '/sw.js') return;

  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).catch(() => caches.open(SHELL).then((c) => c.match('/')).then((r) => r || Response.error())));
    return;
  }
  if (url.pathname.startsWith('/assets/')) {
    e.respondWith(caches.open(ASSETS).then((c) => c.match(req, { ignoreVary: true }).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok) c.put(req, res.clone());
      return res;
    }))));
    return;
  }
  if (PRECACHE.includes(url.pathname)) {
    // small files the app reads at start-up (course list, icons): fresh when online, saved copy offline
    e.respondWith(fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(SHELL).then((c) => c.put(url.pathname, copy)); }
      return res;
    }).catch(() => caches.open(SHELL).then((c) => c.match(url.pathname)).then((r) => r || Response.error())));
  }
});
