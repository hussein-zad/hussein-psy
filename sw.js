/* العلاج النفسي — service worker */
const V = 'v4';
const CORE = 'psy-core-' + V;
const AUDIO = 'psy-audio-v1';

const CORE_FILES = [
  './',
  './index.html',
  './manifest.webmanifest',
  './og.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './pdf/shrah.pdf',
  './pdf/questions.pdf',
  './pdf/terms.pdf',
  './pdf/maps.pdf',
  './maps/m01.png', './maps/m02.png', './maps/m03.png', './maps/m04.png',
  './maps/m05.png', './maps/m06.png', './maps/m07.png', './maps/m08.png',
  './maps/m09.png', './maps/m10.png', './maps/m11.png', './maps/m12.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CORE)
      .then((c) => c.addAll(CORE_FILES))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(
      keys.filter((k) => k !== CORE && k !== AUDIO).map((k) => caches.delete(k))
    )).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // الصوت: من الكاش أولًا (بنرجّع الملف كامل، وده مقبول حتى لو الطلب بـRange)
  if (url.pathname.endsWith('.mp3')) {
    e.respondWith(
      caches.open(AUDIO).then((c) =>
        c.match(url.pathname).then((hit) => {
          if (hit) return hit;
          return fetch(req).then((res) => {
            if (res && res.status === 200) {
              c.put(url.pathname, res.clone()).catch(() => {});
            }
            return res;
          });
        })
      )
    );
    return;
  }

  // التنقل بين الصفحات: الشبكة أولًا عشان التحديثات توصل، والكاش لو مفيش نت
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(CORE).then((c) => c.put('./index.html', copy)).catch(() => {});
        return res;
      }).catch(() => caches.match('./index.html'))
    );
    return;
  }

  // الباقي: كاش أولًا ثم الشبكة مع الحفظ
  e.respondWith(
    caches.match(req).then((hit) => {
      if (hit) return hit;
      return fetch(req).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CORE).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      });
    })
  );
});
