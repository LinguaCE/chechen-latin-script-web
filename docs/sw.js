/* Généré par tools/build.cjs. Met le site en cache : il s'ouvre même hors ligne (la conversion, elle, demande Internet). */
const CACHE = "cls-web-82e4751bc0";
const FILES = [
  "./",
  "LICENSE.txt",
  "NOTICE",
  "THIRD_PARTY_NOTICES.txt",
  "app.js",
  "bigtext.js",
  "config.js",
  "fonts.css",
  "fonts/cinzel-700-latin-ext.woff2",
  "fonts/cinzel-700-latin.woff2",
  "fonts/dancingscript-600-latin-ext.woff2",
  "fonts/dancingscript-600-latin.woff2",
  "fonts/hankengrotesk-500-cyrillic-ext.woff2",
  "fonts/hankengrotesk-500-latin-ext.woff2",
  "fonts/hankengrotesk-500-latin.woff2",
  "fonts/hankengrotesk-600-cyrillic-ext.woff2",
  "fonts/hankengrotesk-600-latin-ext.woff2",
  "fonts/hankengrotesk-600-latin.woff2",
  "fonts/hankengrotesk-700-cyrillic-ext.woff2",
  "fonts/hankengrotesk-700-latin-ext.woff2",
  "fonts/hankengrotesk-700-latin.woff2",
  "fonts/notosans-400-cyrillic-ext.woff2",
  "fonts/notosans-400-cyrillic.woff2",
  "fonts/notosans-400-latin-ext.woff2",
  "fonts/notosans-400-latin.woff2",
  "fonts/notosans-500-cyrillic-ext.woff2",
  "fonts/notosans-500-cyrillic.woff2",
  "fonts/notosans-500-latin-ext.woff2",
  "fonts/notosans-500-latin.woff2",
  "fonts/notosans-dot.woff2",
  "i18n.js",
  "icons/apple-touch-icon.png",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/icon-maskable-512.png",
  "icons/logo-96.png",
  "image.js",
  "index.html",
  "manifest.webmanifest",
  "ocr.js",
  "serveur.js",
  "share.js",
  "styles.css",
  "suggestions.js"
];
// Lecture d'image : gardée seulement après la première image, dans un cache à part (il survit aux mises à jour du site)
const LECTURE = "cls-web-ocr-28983b7523";

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.indexOf('cls-web-') === 0 && k !== CACHE && k !== LECTURE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin === self.location.origin && url.pathname.startsWith(new URL('ocr/', self.registration.scope).pathname)) {
    event.respondWith(caches.open(LECTURE).then((cache) => cache.match(event.request).then((garde) => garde || fetch(event.request).then((r) => { if (r.ok) event.waitUntil(cache.put(event.request, r.clone()).catch(() => {})); return r; }))));
    return;
  }
  event.respondWith(
    caches.match(event.request, { ignoreSearch: true }).then((cached) => cached || fetch(event.request))
  );
});
