// 오프라인에서도 열리도록 앱 파일을 저장해 두는 서비스 워커
// 파일을 바꿔 올릴 때마다 VERSION 숫자를 올리면 사용자 폰의 앱도 새로 받습니다.
const VERSION = 'yp-v31';
const FILES = ['./', 'index.html', 'css/app.css', 'js/recommender.js', 'js/services/external.js', 'js/storage.js', 'js/stamp.js', 'js/rewards.js', 'js/app.js', 'js/data/activities.json', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (u.origin === location.origin) {
    // 앱 파일: 네트워크 먼저, 안 되면 저장본
    e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { const c = r.clone(); caches.open(VERSION).then(x => x.put(e.request, c)); return r; }).catch(() => caches.match(e.request).then(r => r || caches.match('index.html'))));
  } else if (/fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr\.net/.test(u.host)) {
    // 글꼴: 저장본 먼저
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(res => { const c = res.clone(); caches.open(VERSION).then(x => x.put(e.request, c)); return res; })));
  }
});
