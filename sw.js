// Cache offline: serve do cache primeiro, atualiza em segundo plano.
const CACHE = 'af-v1';
const ARQUIVOS = [
  './', './index.html', './manifest.webmanifest', './css/app.css',
  './js/app.js', './js/store.js',
  './js/core/money.js', './js/core/dates.js', './js/core/parser.js', './js/core/stats.js',
  './js/core/alerts.js', './js/core/achievements.js', './js/core/charts.js', './js/core/categorias.js',
  './js/ui/dom.js', './js/ui/form-transacao.js', './js/ui/inicio.js', './js/ui/lancamentos.js',
  './js/ui/metas.js', './js/ui/erros.js', './js/ui/ajustes.js',
  './icons/icon.svg', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((emCache) => {
    const daRede = fetch(e.request).then((resp) => {
      if (resp.ok) { const copia = resp.clone(); caches.open(CACHE).then((c) => c.put(e.request, copia)); }
      return resp;
    }).catch(() => emCache);
    return emCache || daRede;
  }));
});
