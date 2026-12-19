/* Service worker: офлајн работа на страницата.
   Школка (HTML, CSS, JS, слики, слајдови) — кеш при инсталација.
   Материјали (PDF, PPTX, аудио, видео) — кеш на барање, со поддршка за Range (аудио/видео). */
const VERSION = '91f2eeccc7';
const SHELL = 'ft-shell-' + VERSION;
const MEDIA = 'ft-materijali';
const PRECACHE = [
 "./",
 "index.html",
 "esej.html",
 "css/app.css",
 "js/app.js",
 "js/esej.js",
 "js/pwa.js",
 "manifest.webmanifest",
 "ikoni/icon-192.png",
 "ikoni/icon-512.png",
 "ikoni/maskable-512.png",
 "ikoni/apple-touch-icon.png",
 "ikoni/favicon-48.png",
 "sliki/slika01_zglob_po_zglob.webp",
 "sliki/slika02_pet_stolba.webp",
 "sliki/slika03_efekti_populacii.webp",
 "sliki/slika04_prevencija.webp",
 "sliki/slika05_rizik_faktori.webp",
 "sliki/slika06_fms_psihometrija.webp",
 "sliki/slika07_osumchekoren_ciklus.webp",
 "sliki/slika08_struktura_trening.webp",
 "sliki/slika09_metodichki_efekti.webp",
 "sliki/slika10_mezociklus.webp",
 "slajdovi/svetla/01.webp",
 "slajdovi/svetla/02.webp",
 "slajdovi/svetla/03.webp",
 "slajdovi/svetla/04.webp",
 "slajdovi/svetla/05.webp",
 "slajdovi/svetla/06.webp",
 "slajdovi/svetla/07.webp",
 "slajdovi/svetla/08.webp",
 "slajdovi/svetla/09.webp",
 "slajdovi/svetla/10.webp",
 "slajdovi/svetla/11.webp",
 "slajdovi/svetla/12.webp",
 "slajdovi/svetla/13.webp",
 "slajdovi/svetla/14.webp",
 "slajdovi/temna/01.webp",
 "slajdovi/temna/02.webp",
 "slajdovi/temna/03.webp",
 "slajdovi/temna/04.webp",
 "slajdovi/temna/05.webp",
 "slajdovi/temna/06.webp",
 "slajdovi/temna/07.webp",
 "slajdovi/temna/08.webp",
 "slajdovi/temna/09.webp",
 "slajdovi/temna/10.webp",
 "slajdovi/temna/11.webp",
 "slajdovi/temna/12.webp",
 "slajdovi/temna/13.webp",
 "slajdovi/temna/14.webp"
];

self.addEventListener('install', e => {
  // cache: 'reload' — секогаш свежи датотеки од серверот, не од HTTP-кешот на прелистувачот
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(PRECACHE.map(u => new Request(u, { cache: 'reload' })))));
});

self.addEventListener('message', e => {
  if (e.data === 'skipWaiting') self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('ft-shell-') && k !== SHELL) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (url.pathname.includes('/materijali/')) { e.respondWith(media(req)); return; }
  e.respondWith(shell(req));
});

async function shell(req) {
  const hit = await caches.match(req, { ignoreSearch: true });
  if (hit) return hit;
  try {
    const res = await fetch(req);
    if (res.ok && res.type === 'basic') (await caches.open(SHELL)).put(req, res.clone());
    return res;
  } catch (err) {
    if (req.mode === 'navigate') return (await caches.match('index.html')) || Response.error();
    return Response.error();
  }
}

async function media(req) {
  const cache = await caches.open(MEDIA);
  const res = await cache.match(req, { ignoreSearch: true, ignoreVary: true });
  if (!res) return fetch(req);
  const range = req.headers.get('range');
  if (!range) return res;
  const buf = await res.arrayBuffer();
  const size = buf.byteLength;
  const m = /bytes=(\d*)-(\d*)/.exec(range);
  let start = 0, end = size - 1;
  if (m) {
    if (m[1] === '' && m[2] !== '') { start = Math.max(0, size - Number(m[2])); }
    else { start = Number(m[1] || 0); if (m[2] !== '') end = Number(m[2]); }
  }
  if (start >= size) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
  end = Math.min(end, size - 1);
  return new Response(buf.slice(start, end + 1), {
    status: 206,
    headers: {
      'Content-Type': res.headers.get('Content-Type') || 'application/octet-stream',
      'Content-Range': `bytes ${start}-${end}/${size}`,
      'Content-Length': String(end - start + 1),
      'Accept-Ranges': 'bytes'
    }
  });
}
