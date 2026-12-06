/**
 * Mini Arcade
 * Service Worker
 *
 * 提供離線快取支援：
 * - install：預快取核心靜態資源與所有遊戲 CSS / JS
 * - activate：清除舊版快取並立即接管頁面
 * - fetch：僅攔截同源 GET 請求，略過外部網域（如 Google Tag Manager）
 */

const CACHE_PREFIX = "mini-arcade-";
const CACHE_NAME = `${CACHE_PREFIX}v4`;

const PRECACHE_ASSETS = [
    "./",
    "./index.html",
    "./suggestion.html",
    "./manifest.json",
    "./assets/icons/favicon.svg",
    "./css/main.css",
    "./css/virtual-joystick.css",
    "./css/controls.css",
    "./css/suggestion.css",
    "./css/games/snake.css",
    "./css/games/2048.css",
    "./css/games/minesweeper.css",
    "./css/games/tetris.css",
    "./css/games/flappy-sky.css",
    "./css/games/drive-ahead.css",
    "./css/games/honey-cat-volleyball.css",
    "./js/storage.js",
    "./js/audio.js",
    "./js/virtual-joystick.js",
    "./js/utils/canvas-input.js",
    "./js/games/snake.js",
    "./js/games/2048.js",
    "./js/games/minesweeper.js",
    "./js/games/tetris.js",
    "./js/games/flappy-sky.js",
    "./js/games/drive-ahead.js",
    "./js/games/honey-cat-volleyball.js",
    "./js/app.js",
    "./js/footer.js",
    "./js/suggestion.js"
];

function isCacheableResponse(response) {
    return (
        Boolean(response) &&
        response.ok &&
        response.type === "basic"
    );
}

self.addEventListener("install", event => {
    event.waitUntil(
        caches
            .open(CACHE_NAME)
            .then(cache => cache.addAll(PRECACHE_ASSETS))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener("activate", event => {
    event.waitUntil(
        caches
            .keys()
            .then(cacheNames =>
                Promise.all(
                    cacheNames
                        .filter(
                            cacheName =>
                                cacheName.startsWith(CACHE_PREFIX) &&
                                cacheName !== CACHE_NAME
                        )
                        .map(cacheName => caches.delete(cacheName))
                )
            )
            .then(() => self.clients.claim())
    );
});

self.addEventListener("fetch", event => {
    const { request } = event;

    if (request.method !== "GET") {
        return;
    }

    const requestUrl = new URL(request.url);

    if (requestUrl.origin !== self.location.origin) {
        return;
    }

    if (request.mode === "navigate") {
        event.respondWith(
            fetch(request)
                .then(async networkResponse => {
                    if (isCacheableResponse(networkResponse)) {
                        try {
                            const cache = await caches.open(CACHE_NAME);
                            await cache.put(request, networkResponse.clone());
                        } catch {
                            // 忽略快取寫入失敗，仍回傳網路回應
                        }
                    }

                    return networkResponse;
                })
                .catch(async () => {
                    const cache = await caches.open(CACHE_NAME);
                    const cachedResponse = await cache.match(request);

                    if (cachedResponse) {
                        return cachedResponse;
                    }

                    const fallbackResponse = await cache.match("./index.html");

                    if (fallbackResponse) {
                        return fallbackResponse;
                    }

                    return new Response("Offline", {
                        status: 503,
                        statusText: "Service Unavailable"
                    });
                })
        );
        return;
    }

    const networkUpdate = caches.open(CACHE_NAME).then(cache =>
        fetch(request)
            .then(networkResponse => {
                if (isCacheableResponse(networkResponse)) {
                    return cache
                        .put(request, networkResponse.clone())
                        .catch(() => {})
                        .then(() => networkResponse);
                }

                return networkResponse;
            })
            .catch(() => null)
    );

    event.waitUntil(networkUpdate);

    event.respondWith(
        caches.open(CACHE_NAME).then(async cache => {
            const cachedResponse = await cache.match(request);

            if (cachedResponse) {
                return cachedResponse;
            }

            const networkResponse = await networkUpdate;

            if (networkResponse) {
                return networkResponse;
            }

            return new Response("Offline", {
                status: 503,
                statusText: "Service Unavailable"
            });
        })
    );
});
