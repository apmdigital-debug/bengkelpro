/* Service worker BengkelPro: aset statis cache-dulu + segarkan di latar; navigasi jaringan-dulu
   dengan cadangan offline; permintaan ke Google Apps Script TIDAK PERNAH di-cache. */
var CACHE = 'bengkelpro-1.1.2';
var ASET = [
  "./",
  "./index.html",
  "./manifest.json",
  "./css/app.css",
  "./js/config.js",
  "./js/inti.js",
  "./js/struk.js",
  "./js/halaman.js",
  "./js/halaman2.js",
  "./js/vendor/qrcode.js",
  "./icons/icon-192.png",
  "./icons/icon-512.png"
];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(ASET); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request, url = new URL(req.url);
  if (req.method !== 'GET') return;
  if (/script\.google(usercontent)?\.com$/.test(url.hostname) || /googleusercontent\.com$/.test(url.hostname) && url.pathname.indexOf('/macros/') >= 0) return;   // API: selalu jaringan
  if (/\.pdf$/i.test(url.pathname)) return;   // PDF panduan: dibuka langsung dari jaringan, tidak masuk cache halaman
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(function (r) { var c = r.clone(); caches.open(CACHE).then(function (x) { x.put('./index.html', c); }); return r; }).catch(function () { return caches.match('./index.html'); }));
    return;
  }
  if (url.origin !== location.origin && !/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) return;
  if (/\/js\/config\.js$/.test(url.pathname)) {   // alamat server: selalu ambil terbaru bila online
    e.respondWith(fetch(req).then(function (r) { var c = r.clone(); caches.open(CACHE).then(function (x) { x.put(req, c); }); return r; }).catch(function () { return caches.match(req, { ignoreSearch: true }); }));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: url.origin === location.origin }).then(function (hit) {
    var jaringan = fetch(req).then(function (r) { if (r && r.ok) { var c = r.clone(); caches.open(CACHE).then(function (x) { x.put(req, c); }); } return r; }).catch(function () { return hit; });
    return hit || jaringan;
  }));
});
