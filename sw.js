// Offline copy of the gallery. Only runs on devices that pressed "Save" on /offline.
// Online: always the newest from the site. Offline, or stuck for 4 s: the saved copy.
const NAME = 'wx-offline';
const FIXED = /^https:\/\/(cdn\.jsdelivr\.net|fonts\.gstatic\.com|dl\.polyhaven\.org)\//; // these never change: saved copy first
const OTHER = /^https:\/\/(fonts\.googleapis\.com|media\.smacadams\.com)\//;
const key = (u) => { u = new URL(u); return u.origin === location.origin ? u.origin + u.pathname.replace(/index\.html$/, '').replace(/\.html$/, '') : u.href; };
addEventListener('install', () => skipWaiting());
addEventListener('activate', (e) => e.waitUntil(clients.claim()));
const good = (r, u) => r.ok && r.type !== 'opaque' && !(/\.(js|css|jpe?g|png|svg|glb|json|webp|mp4|hdr|wasm)$/i.test(new URL(u).pathname) && /text\/html/.test(r.headers.get('content-type') || ''));
const keep = async (u, r) => { const c = await caches.open(NAME); await c.put(key(u), new Response(await r.blob(), { headers: { 'content-type': r.headers.get('content-type') || '' } })); };
addEventListener('fetch', (e) => {
  const q = e.request, u = q.url, own = u.startsWith(location.origin + '/');
  if (q.method !== 'GET' || q.headers.has('range') || !(own || FIXED.test(u) || OTHER.test(u))) return;
  e.respondWith((async () => {
    const saved = await (await caches.open(NAME)).match(key(u));
    if (saved && FIXED.test(u)) return saved;
    const net = fetch(q).then((r) => { if (good(r, u)) e.waitUntil(keep(u, r.clone()).catch(() => {})); return r; });
    if (!saved) return net;
    net.catch(() => {});
    return Promise.race([net.then((r) => r.status >= 500 ? saved : r).catch(() => saved), new Promise((ok) => setTimeout(() => ok(saved), 4000))]);
  })());
});
