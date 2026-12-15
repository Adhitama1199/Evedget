// Evedget · service worker: aplikasi tetap bisa dibuka tanpa internet dan bisa dipasang di layar HP.
// - File aplikasi: ambil dari jaringan dulu (selalu versi terbaru saat online), simpanan di HP dipakai saat offline
//   atau jaringan lebih lambat dari 4 detik.
// - Huruf Plus Jakarta Sans (Google Fonts): disimpan di HP saat pertama dimuat, lalu dipakai dari simpanan.
// - Panggilan ke Apps Script (data panitia, POST) tidak pernah disimpan di sini; data offline diurus antrean kirim.
// Ganti VERSI setiap kali daftar FILE berubah.
const VERSI = '2026-12-15.1';
const CACHE_APP = 'evedget-app-' + VERSI;
const CACHE_HURUF = 'evedget-huruf';
const BATAS_MS = 4000;
const HURUF_CSS = 'https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;600;700;800&display=swap';
const FILE = [
  './', 'index.html', 'daftar.html', 'config.js', 'manifest.json',
  'css/tokens.css', 'css/app.css',
  'js/format.js', 'js/hitung.js', 'js/ikon.js', 'js/morph.js', 'js/db.js', 'js/foto.js', 'js/api.js', 'js/pembacaNota.js',
  'js/contoh.js', 'js/cetak.js', 'js/sinkron.js', 'js/layar.js', 'js/app.js', 'js/daftar.js',
  'aset/logo-terang.svg', 'aset/logo-gelap.svg', 'aset/ikon-aplikasi.svg', 'aset/icon-192.png', 'aset/icon-512.png',
  'aset/icon-maskable-512.png', 'aset/apple-touch-icon.png', 'aset/favicon-32.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const app = await caches.open(CACHE_APP);
    await app.addAll(FILE.map((f) => new Request(f, { cache: 'reload' })));
    // Huruf: usaha terbaik, tidak menggagalkan pemasangan kalau sedang offline.
    try { const h = await caches.open(CACHE_HURUF); if (!(await h.match(HURUF_CSS))) await h.add(HURUF_CSS); } catch (err) { /* dicoba lagi saat halaman memuat huruf */ }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const nama = await caches.keys();
    await Promise.all(nama.filter((k) => k.startsWith('evedget-app-') && k !== CACHE_APP).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === self.location.origin) { e.respondWith(jaringanDulu(req)); return; }
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') e.respondWith(simpananDulu(req));
});

async function jaringanDulu(req) {
  const cache = await caches.open(CACHE_APP);
  const jaringan = fetch(req).then((res) => {
    if (res && res.ok && res.type === 'basic') cache.put(req, res.clone()).catch(() => {});
    return res;
  });
  try {
    return await Promise.race([jaringan, new Promise((_, gagal) => setTimeout(() => gagal(new Error('lambat')), BATAS_MS))]);
  } catch (err) {
    const simpan = (await cache.match(req, { ignoreSearch: true })) || (req.mode === 'navigate' ? await cache.match('index.html') : null);
    if (simpan) return simpan;
    return jaringan.catch(() => Response.error());
  }
}

async function simpananDulu(req) {
  const cache = await caches.open(CACHE_HURUF);
  const ada = await cache.match(req);
  if (ada) return ada;
  try {
    const res = await fetch(req);
    if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone()).catch(() => {});
    return res;
  } catch (err) {
    return Response.error();
  }
}
