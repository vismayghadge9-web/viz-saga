"use strict";
const CACHE_NAME = "viz-nexus-shell-v1";
const SHELL = ["/", "/index.html", "/style.css", "/navigation.js", "/install-prompt.css", "/favicon.svg", "/icons/nexus-192.svg", "/icons/nexus-512.svg", "/site.webmanifest"];
self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(SHELL)).catch(() => {}).then(() => self.skipWaiting()));
});
self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith("viz-nexus-shell-") && key !== CACHE_NAME).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;
  const url = new URL(request.url);
  if (request.mode === "navigate") {
    event.respondWith(fetch(request).then(response => {
      if (url.pathname === "/" || url.pathname === "/index.html") {
        const copy = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put("/index.html", copy));
      }
      return response;
    }).catch(() => (url.pathname === "/" ? caches.match("/index.html") : caches.match(request))));
    return;
  }
  if (/\.(?:css|js|svg|png|webp|woff2)$/.test(url.pathname)) {
    event.respondWith(fetch(request).then(response => {
      if (response.ok) {
        const copy = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
      }
      return response;
    }).catch(() => caches.match(request)));
  }
});