/* Service worker — chạy offline sau lần mở đầu. Đổi tên CACHE mỗi lần cập nhật app. */
const CACHE = 'ga-app-v2-2026-11-22';
const ASSETS = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  // Thời tiết (Open-Meteo): luôn lấy mạng, không cache
  if (url.hostname.indexOf('open-meteo.com') >= 0) return;
  // Trang app: ưu tiên mạng để nhận bản mới, mất mạng thì dùng cache
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).then(res => { const c = res.clone(); caches.open(CACHE).then(x => x.put('./index.html', c)); return res; })
      .catch(() => caches.match('./index.html')));
    return;
  }
  e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(res => {
    if (res && res.status === 200 && e.request.method === 'GET') { const c = res.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); }
    return res; })));
});
