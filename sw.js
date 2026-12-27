/* Offline: semua berkas disimpan saat pertama dibuka. Naikkan VERSION setiap kali memperbarui game. */
const VERSION = 'kcm-v1.0.0';
const FILES = ['./', 'index.html', 'css/style.css', 'js/config.js', 'js/engine.js', 'js/core.js', 'js/meta.js', 'js/online.js', 'js/game.js', 'js/ui.js', 'js/app.js', 'manifest.webmanifest', 'assets/logo.png', 'assets/mascot.png', 'assets/icon-192.png', 'assets/icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('kcm-') && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // API online tidak di-cache
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request).catch(() => caches.match('index.html'))));
});
