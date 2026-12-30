const CACHE_NAME = "pos-siang-malam-v1";

const APP_FILES = [
    "./",
    "./index.html",
    "./manifest.json",
    "./offline.html",
    "./css/style.css",
    "./js/app.js",
    "./icons/icon-192.png",
    "./icons/icon-512.png",
    "./icons/icon-512-maskable.png"
];

// Proses instalasi Service Worker
self.addEventListener("install", event => {

    event.waitUntil(
        caches.open(CACHE_NAME)
        .then(cache => {
            return cache.addAll(APP_FILES);
        })
    );

    self.skipWaiting();
});

// Proses aktivasi
self.addEventListener("activate", event => {

    event.waitUntil(

        caches.keys().then(keys => {

            return Promise.all(

                keys
                .filter(key => key !== CACHE_NAME)
                .map(key => caches.delete(key))

            );

        })

    );

    self.clients.claim();
});

// Mengelola permintaan halaman dan file
self.addEventListener("fetch", event => {

    const request = event.request;

    // Hanya menangani permintaan GET
    if (request.method !== "GET") {
        return;
    }

    const url = new URL(request.url);

    // Hanya menangani sumber daya dari origin yang sama
    if (url.origin !== self.location.origin) {
        return;
    }

    // Strategi Network First untuk navigasi halaman
    if (request.mode === "navigate") {

        event.respondWith(

            fetch(request)
            .then(response => {

                if (response.ok) {

                    const copy = response.clone();

                    caches.open(CACHE_NAME)
                    .then(cache => {
                        cache.put(request, copy);
                    });

                }

                return response;

            })
            .catch(async () => {

                const cached =
                    await caches.match(request);

                if (cached) {
                    return cached;
                }

                return caches.match("./offline.html");

            })

        );

        return;
    }

    // Strategi Cache First untuk aset statis
    event.respondWith(

        caches.match(request)
        .then(cached => {

            if (cached) {
                return cached;
            }

            return fetch(request);

        })

    );

});