/* Service worker Catatan Wulan: membuat aplikasi bisa dibuka tanpa internet.
   Naikkan VERSI setiap kali file aplikasi diubah supaya cache lama diganti. */
const VERSI = 'v1';
const INTI = 'inti-' + VERSI;
const LUAR = 'luar-' + VERSI;
const FILE_INTI = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png'
];
const MATHJAX = 'https://cdnjs.cloudflare.com/ajax/libs/mathjax/3.2.2/es5/tex-svg.min.js';

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(INTI);
    await c.addAll(FILE_INTI);
    try {
      const l = await caches.open(LUAR);
      const r = await fetch(MATHJAX, { mode: 'no-cors' });
      await l.put(MATHJAX, r);
    } catch (_) { /* tanpa internet saat pemasangan: disimpan nanti saat dibuka online */ }
  })());
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const nama = await caches.keys();
    await Promise.all(nama.filter((n) => n !== INTI && n !== LUAR).map((n) => caches.delete(n)));
    await self.clients.claim();
  })());
});

async function segarkan(req, cacheName) {
  const c = await caches.open(cacheName);
  const cocok = await c.match(req, { ignoreSearch: true });
  const jaringan = fetch(req).then((res) => {
    if (res && (res.ok || res.type === 'opaque')) c.put(req, res.clone());
    return res;
  }).catch(() => null);
  return cocok || (await jaringan) || Response.error();
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      const c = await caches.open(INTI);
      const cocok = await c.match('./index.html');
      const jaringan = fetch(req).then((res) => {
        if (res && res.ok) c.put('./index.html', res.clone());
        return res;
      }).catch(() => null);
      return cocok || (await jaringan) || Response.error();
    })());
    return;
  }

  if (url.origin === self.location.origin) {
    e.respondWith(segarkan(req, INTI));
    return;
  }

  const hostLuar = ['cdnjs.cloudflare.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];
  if (hostLuar.includes(url.hostname)) {
    e.respondWith(segarkan(req, LUAR));
  }
});
