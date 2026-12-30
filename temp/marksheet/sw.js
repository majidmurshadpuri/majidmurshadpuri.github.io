const CACHE = "sample-marksheet-v5";
const FILES = ["./", "index.html", "install.html", "drive.js", "manifest.webmanifest", "icon-192.png", "icon-512.png", "icon-maskable.png",
  "https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js",
  "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith("sample-marksheet-") && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// Fresh copy when online, saved copy when offline
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  if (/(^|\.)(googleapis\.com|accounts\.google\.com)$/.test(new URL(e.request.url).hostname)) return;  // never cache Drive or sign-in
  e.respondWith(fetch(e.request).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return res;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
