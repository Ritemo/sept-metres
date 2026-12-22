// Changer la version à chaque mise en ligne, sinon les téléphones gardent l'ancien jeu
const VERSION = 'sept-metres-v26';
const FICHIERS = ['./', './index.html', './manifest.json', './icone.svg', ...['rioz', 'doubs', 'gy', 'franois', 'ponta', 'beex', 'gilley', 'danj', 'maiche', 'lure', 'vesoul', 'palente'].map(c => `./logos/${c}.png`)];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(FICHIERS))); self.skipWaiting(); });
// Ne supprime que les anciens caches de Sept Mètres : ceux de Carton Plein restent intacts
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('sept-metres-') && n !== VERSION && n !== 'sept-metres-logos').map(n => caches.delete(n))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (u.host === 'media-logos-clubs.ffhandball.fr') { // logos des clubs : une fois vus, ils restent disponibles hors ligne
    e.respondWith(caches.open('sept-metres-logos').then(c => c.match(e.request).then(m => m || fetch(e.request).then(r => { c.put(e.request, r.clone()); return r; }))));
    return;
  }
  if (u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(VERSION).then(x => x.put(e.request, c)); return r; }).catch(() => caches.match(e.request)));
});
