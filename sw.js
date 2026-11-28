/* Service worker Ekosistem: Rahasia Hutan.
   Naikkan VERSI setiap kali file inti diubah agar perangkat mengambil versi baru. */
const VERSI = "mpi-ekosistem-v6";
const CORE = [
  "./",
  "./index.html",
  "./css/style.css",
  "./js/app.js",
  "./manifest.webmanifest",
  "./assets/fonts/baloo2-latin.woff2",
  "./assets/img/karakter-tanam.png",
  "./assets/img/karakter-tunjuk.png",
  "./assets/img/peta-kuis.jpg",
  "./assets/img/materi-3.jpg",
  "./assets/ui/ruang-bg.jpg",
  "./assets/ui/ruang-char.png",
  "./assets/ui/judul-ruang.png",
  "./assets/ui/btn-tujuan.png",
  "./assets/ui/btn-materi.png",
  "./assets/ui/btn-video.png",
  "./assets/ui/btn-kuis.png",
  "./assets/ui/btn-mulai.png",
  "./assets/ui/tujuan.png",
  "./assets/ui/point-1.jpg",
  "./assets/ui/point-2.jpg",
  "./assets/ui/point-3.jpg",
  "./assets/icon-180.png",
  "./assets/icon-192.png",
  "./assets/icon-512.png",
  "./assets/icon-maskable-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(VERSI).then((cache) => cache.addAll(CORE)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== VERSI).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Video besar dibiarkan diurus browser; jangan simpan respons Range.
  if (url.pathname.endsWith(".mp4") || request.headers.has("range")) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(VERSI).then((cache) => cache.put(request, copy));
          return response;
        })
        .catch(() => caches.match(request).then((cached) => cached || caches.match("./index.html")))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(VERSI).then((cache) => cache.put(request, copy));
        }
        return response;
      });
    })
  );
});