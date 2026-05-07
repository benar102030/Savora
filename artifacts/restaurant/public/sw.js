const VERSION = "savora-pwa-v1";
const APP_SHELL_CACHE = `${VERSION}-app-shell`;
const API_CACHE = `${VERSION}-api`;
const STATIC_CACHE = `${VERSION}-static`;

const APP_SHELL = [
  "/",
  "/admin",
  "/kitchen",
  "/employee",
  "/index.html",
  "/manifest.webmanifest",
  "/favicon.svg",
  "/savora-logo.jpg"
];

const CACHEABLE_API_PATHS = [
  "/api/auth/me",
  "/api/categories",
  "/api/menu-items",
  "/api/tables",
  "/api/orders",
  "/api/requests",
  "/api/reports/summary",
  "/api/reports/top-items",
  "/api/reports/dashboard",
  "/api/reports/reviews"
];

function isSameOrigin(url) {
  return url.origin === self.location.origin;
}

function isNavigationRequest(request) {
  return request.mode === "navigate" || request.headers.get("accept")?.includes("text/html");
}

function isStaticAsset(url) {
  return isSameOrigin(url) && (
    url.pathname.startsWith("/assets/") ||
    url.pathname.endsWith(".css") ||
    url.pathname.endsWith(".js") ||
    url.pathname.endsWith(".jpg") ||
    url.pathname.endsWith(".jpeg") ||
    url.pathname.endsWith(".png") ||
    url.pathname.endsWith(".svg") ||
    url.pathname.endsWith(".webp") ||
    url.pathname.endsWith(".woff2")
  );
}

function isCacheableApiGet(request, url) {
  if (request.method !== "GET" || !isSameOrigin(url)) return false;
  return CACHEABLE_API_PATHS.some((path) => url.pathname === path || url.pathname.startsWith(`${path}/`));
}

async function putIfOk(cacheName, request, response) {
  if (!response || !response.ok) return;
  const cache = await caches.open(cacheName);
  await cache.put(request, response.clone());
}

async function networkFirst(request, cacheName) {
  try {
    const response = await fetch(request);
    await putIfOk(cacheName, request, response);
    return response;
  } catch (error) {
    const cached = await caches.match(request);
    if (cached) return cached;
    throw error;
  }
}

async function staleWhileRevalidate(request, cacheName) {
  const cached = await caches.match(request);
  const refresh = fetch(request)
    .then(async (response) => {
      await putIfOk(cacheName, request, response);
      return response;
    })
    .catch(() => undefined);

  return cached || refresh || fetch(request);
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(APP_SHELL_CACHE)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => !key.startsWith(VERSION))
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);

  if (isNavigationRequest(request) && isSameOrigin(url)) {
    event.respondWith(
      networkFirst(request, APP_SHELL_CACHE)
        .catch(() => caches.match("/index.html"))
    );
    return;
  }

  if (isCacheableApiGet(request, url)) {
    event.respondWith(networkFirst(request, API_CACHE));
    return;
  }

  if (request.method === "GET" && isStaticAsset(url)) {
    event.respondWith(staleWhileRevalidate(request, STATIC_CACHE));
  }
});
