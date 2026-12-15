/* Les romans de Papy — lecture sans connexion.
   Les pages et les livres viennent d'abord d'Internet (pour avoir la dernière version),
   et de la mémoire de l'appareil quand il n'y a pas de connexion. */
const CACHE = 'romans-papy-v4';
const FICHIERS = [
  './', 'index.html', 'commun/romans.css', 'manifest.webmanifest',
  
  'images/invitee-cote-pavee.webp', 'images/invitee-cote-pavee-petite.webp',
  'images/berger-de-vialet.webp', 'images/berger-de-vialet-petite.webp',


  'icones/favicon-48.png', 'icones/apple-touch-icon.png', 'icones/icone-192.png', 'icones/icone-512.png'
];

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())
));

self.addEventListener('message', e => {
  if (!e.data || e.data.type !== 'telecharger') return;
  e.waitUntil(caches.open(CACHE).then(async c => {
    let erreurs = 0;
    for (const f of FICHIERS) { try { const r = await fetch(f, { cache: 'no-cache' }); if (r.ok) await c.put(f, r); else erreurs++; } catch (_) { erreurs++; } }
    e.source && e.source.postMessage({ type: 'horsligne', erreurs });
  }));
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const frais = /\.(html|json|js|css|webmanifest)$/.test(url.pathname) || url.pathname.endsWith('/');
  if (frais) {
    e.respondWith(fetch(e.request).then(r => {
      if (r.ok) { const copie = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copie)); }
      return r;
    }).catch(() => caches.match(e.request, { ignoreSearch: true })));
  } else {
    e.respondWith(caches.match(e.request).then(m => m || fetch(e.request).then(r => {
      if (r.ok) { const copie = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copie)); }
      return r;
    })));
  }
});
