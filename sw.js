/**
 * Honeycat Arcade
 * Service Worker
 *
 * 提供離線快取支援：
 * - install：以最新網路內容預快取核心靜態資源與所有遊戲 CSS / JS
 * - activate：清除舊版快取並立即接管頁面
 * - fetch：同源 GET 請求採網路優先（驗證最新版並更新快取），離線時回退快取；略過外部網域（如 Google Tag Manager）
 */

const CACHE_PREFIX = "mini-arcade-";
const CACHE_NAME = `${CACHE_PREFIX}v19`;

const PRECACHE_ASSETS = [
    "./",
    "./index.html",
    "./suggestion.html",
    "./manifest.json",
    "./assets/icons/favicon.svg",
    "./assets/icons/logo-app-icon.svg",
    "./assets/icons/logo-icon-light.svg",
    "./assets/icons/logo-icon-dark.svg",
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
    "./js/i18n.js",
    "./js/audio.js",
    "./js/virtual-joystick.js",
    "./js/gamepad.js",
    "./js/games-manifest.js",
    "./js/daily-challenge.js",
    "./js/achievements.js",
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
        response.type === "basic" &&
        !response.redirected
    );
}

async function precacheAssets(cache) {
    await Promise.all(
        PRECACHE_ASSETS.map(async asset => {
            const response = await fetch(
                new Request(asset, { cache: "reload" })
            );

            if (!response.ok) {
                throw new Error(
                    `Failed to precache ${asset}: HTTP ${response.status}`
                );
            }

            await cache.put(asset, response);
        })
    );
}

self.addEventListener("install", event => {
    event.waitUntil(
        caches
            .open(CACHE_NAME)
            .then(precacheAssets)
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

async function networkFirst(request, { fallbackToIndex = false } = {}) {
    const cache = await caches.open(CACHE_NAME);

    try {
        const networkResponse = await fetch(request.url, {
            cache: "no-cache",
            credentials: "same-origin"
        });

        if (fallbackToIndex && networkResponse.redirected) {
            return Response.redirect(networkResponse.url, 302);
        }

        if (isCacheableResponse(networkResponse)) {
            try {
                await cache.put(request, networkResponse.clone());
            } catch {
                // 忽略快取寫入失敗，仍回傳最新網路回應
            }

            return networkResponse;
        }

        const cachedResponse = await cache.match(request);

        if (cachedResponse) {
            return cachedResponse;
        }

        return networkResponse;
    } catch {
        const cachedResponse = await cache.match(request);

        if (cachedResponse) {
            return cachedResponse;
        }

        if (fallbackToIndex) {
            const fallbackResponse = await cache.match("./index.html");

            if (fallbackResponse) {
                return fallbackResponse;
            }
        }

        return new Response("Offline", {
            status: 503,
            statusText: "Service Unavailable"
        });
    }
}

self.addEventListener("fetch", event => {
    const { request } = event;

    if (request.method !== "GET") {
        return;
    }

    const requestUrl = new URL(request.url);

    if (requestUrl.origin !== self.location.origin) {
        return;
    }

    event.respondWith(
        networkFirst(request, {
            fallbackToIndex: request.mode === "navigate"
        })
    );
});
