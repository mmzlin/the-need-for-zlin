// Mezipaměť pro prohlížeč: nejdřív síť, při výpadku poslední uložená verze. Obchody ji nepoužívají, hra je v balíčku.
var CACHE = 'nfz-e6d0a8948501';   // doplní build.js
var ASSETS = [
  './',
  './index.html',
  './game.min.js',
  './three.min.js',
  './config.js',
  './manifest.webmanifest',
  './favicon.svg',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png',
  './saira.woff2',
  './saira-italic.woff2',
  './privacy.html',
  './support.html',
  './doc.css',
  './legal.js'
];

self.addEventListener('install', function (event) {
  event.waitUntil(caches.open(CACHE).then(function (cache) {
    // mimo mezipaměť prohlížeče, ať se neuloží stará verze
    return cache.addAll(ASSETS.map(function (url) { return new Request(url, { cache: 'reload' }); }));
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (event) {
  event.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (key) { return key !== CACHE; }).map(function (key) { return caches.delete(key); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.indexOf('/api/') !== -1) return;
  event.respondWith(fetch(req).then(function (res) {
    if (res && res.ok && res.type === 'basic') {
      var copy = res.clone();
      caches.open(CACHE).then(function (cache) { cache.put(req, copy); });
    }
    return res;
  }).catch(function () {
    // nejdřív přesně tahle verze, pak bez ?v=, jak skripty uložila instalace
    return caches.match(req).then(function (hit) { return hit || caches.match(req, { ignoreSearch: true }); }).then(function (hit) {
      if (hit) return hit;
      if (req.mode === 'navigate') return caches.match('./index.html');
      return Promise.reject(new Error('offline'));
    });
  }));
});
