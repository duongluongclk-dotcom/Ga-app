/* Service worker — chạy offline sau lần mở đầu. Tên CACHE do tools/build.js đặt theo phiên bản app. */
const CACHE = 'ga-app-2026-12-24.3';
const ASSETS = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
/* gọi mạng có hạn thời gian: quá hạn thì dùng bản đã lưu (mạng chập chờn ở trại) */
const withTimeout = (p, ms) => new Promise((res, rej) => { const t = setTimeout(() => rej(new Error('timeout')), ms); p.then(v => { clearTimeout(t); res(v); }, e => { clearTimeout(t); rej(e); }); });
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  /* Thời tiết (Open-Meteo): luôn lấy mạng, không cache */
  if (url.hostname.indexOf('open-meteo.com') >= 0) return;
  /* Trang app: ưu tiên mạng (≤ 5 giây) để nhận bản mới; chỉ lưu bản tải thành công; mất mạng thì dùng cache */
  if (e.request.mode === 'navigate') {
    e.respondWith(withTimeout(fetch(e.request), 5000).then(res => {
      if (res && res.ok) { const c = res.clone(); caches.open(CACHE).then(x => x.put('./index.html', c)); return res; }
      return caches.match('./index.html').then(h => h || res);
    }).catch(() => caches.match('./index.html').then(h => h || new Response('Mất mạng và chưa có bản lưu — mở lại khi có mạng.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }))));
    return;
  }
  e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(res => {
    if (res && res.ok && e.request.method === 'GET') { const c = res.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); }
    return res;
  })));
});
