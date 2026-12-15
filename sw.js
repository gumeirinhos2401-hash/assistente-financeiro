// Cache offline: serve do cache primeiro, atualiza em segundo plano.
// Troque a versão a cada publicação para forçar a atualização completa.
const CACHE = 'af-v2';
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
  const daRede = fetch(e.request).then(async (resp) => {
    if (resp.ok) { const c = await caches.open(CACHE); await c.put(e.request, resp.clone()); }
    return resp;
  });
  e.waitUntil(daRede.catch(() => {}));
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((emCache) => emCache || daRede));
});
