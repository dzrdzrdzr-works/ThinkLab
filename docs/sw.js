'use strict';
const scopeURL = new URL(self.registration.scope);
const prefix = 'thinklab:' + encodeURIComponent(scopeURL.pathname) + ':';
const cacheName = prefix + '47a859bd6b73984f';
const names = ["game-theory/index.html","game-theory/manifest.webmanifest","index.html","manifest.webmanifest","icon-192.png","icon-512.png"];
const urls = names.map(name => new URL(name, scopeURL).href);
const home = new URL('index.html', scopeURL).href;

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll(urls.map(url => new Request(url, {cache:'reload'})));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const old = (await caches.keys()).filter(k => k.startsWith(prefix) && k !== cacheName);
    await Promise.all(old.map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  url.search = '';
  url.hash = '';
  const key = url.href === scopeURL.href ? home : url.href;
  if (!urls.includes(key)) return;
  event.respondWith((async () => {
    // Prefer fresh files on each visit. A new worker replaces the complete offline set.
    try {
      const response = await fetch(event.request, {cache:'no-cache'});
      if (response.status < 500) return response;
    } catch { /* disconnected */ }
    return await caches.match(key,{cacheName}) || Response.error();
  })());
});
