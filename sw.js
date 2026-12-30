// Service worker Akaun Pemasangan.
// Halaman (HTML) sentiasa diambil dari rangkaian dahulu, jadi kod terbaru terus digunakan.
// Panggilan Supabase dan apa-apa alamat luar tidak disentuh langsung (tidak disimpan).
const CACHE = 'akaun-pwa-v1';
const STATIC = /\.(png|webmanifest)$/;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // Supabase, fon dan lain-lain: terus ke rangkaian
  if (!url.pathname.startsWith(new URL('./', self.location).pathname)) return;

  if (req.mode === 'navigate' || url.pathname.endsWith('.html') || url.pathname.endsWith('/')) {
    // Rangkaian dahulu; salinan simpanan hanya jika tiada internet.
    e.respondWith((async () => {
      try {
        const res = await fetch(req, {cache: 'no-store'});
        if (res.ok) { const c = await caches.open(CACHE); c.put(url.pathname, res.clone()); }
        return res;
      } catch (err) {
        const hit = await caches.match(url.pathname);
        if (hit) return hit;
        return new Response('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><body style="font:16px system-ui;padding:24px">Tiada sambungan internet. Sila cuba lagi apabila talian kembali.</body>', {status: 503, headers: {'Content-Type': 'text/html; charset=utf-8'}});
      }
    })());
    return;
  }

  if (STATIC.test(url.pathname)) {
    // Ikon dan manifest: rangkaian dahulu juga, simpanan sebagai sandaran.
    e.respondWith(fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req)));
  }
});
