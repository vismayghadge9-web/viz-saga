"use strict";
const CACHE_NAME = "viz-nexus-shell-v1";
const SHELL = ["/", "/index.html", "/style.css", "/navigation.js", "/install-prompt.css", "/favicon.svg", "/icons/nexus-192.svg", "/icons/nexus-512.svg", "/site.webmanifest"];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(SHELL))
      .catch(() => {})
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key.startsWith("viz-nexus-shell-") && key !== CACHE_NAME).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;
  const url = new URL(request.url);

  // Only the public homepage is an offline navigation fallback. Authenticated,
  // profile, community and other user-specific pages are never cached as pages.
  if (request.mode === "navigate" && (url.pathname === "/" || url.pathname === "/index.html")) {
    event.respondWith(
      fetch(request).then(response => {
        if (response.ok) caches.open(CACHE_NAME).then(cache => cache.put("/index.html", response.clone()));
        return response;
      }).catch(() => caches.match("/index.html"))
    );
    return;
  }

  // Network-first static assets; API and user-specific data are never cached.
  if (/\.(?:css|js|svg|png|webp|woff2)$/.test(url.pathname)) {
    event.respondWith(
      fetch(request).then(response => {
        if (response.ok) caches.open(CACHE_NAME).then(cache => cache.put(request, response.clone()));
        return response;
      }).catch(() => caches.match(request))
    );
  }
});
