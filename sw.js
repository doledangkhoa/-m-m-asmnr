'use strict';

// Cache names include the project path. Other Pages sites can share this origin.
const prefix = 'dem-em:' + self.registration.scope;
const revision = 'stillwater-dusk';
const shell = prefix + 'shell-' + revision;
const recordings = prefix + 'recordings';
const files = [
  './', 'index.html', 'style.css', 'app.js', 'catalog.js', 'language.js', 'audio.js',
  'scene.js', 'synth.js', 'synth-worker.js', 'offline.js', 'manifest.webmanifest', 'icon.svg',
  'icon-192.png', 'icon-512.png',
  ...['latin','latin-ext'].map(s => 'fonts/dm-sans-' + s + '-wght-normal.woff2'),
  ...['latin','latin-ext','vietnamese'].flatMap(s => ['normal','italic'].map(
    style => 'fonts/playfair-display-' + s + '-wght-' + style + '.woff2'))
];
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(shell);
    // Pages can still serve the old HTML at the root when the new JS arrives.
    // Request one revision across the shell. Reads below ignore the query.
    await cache.addAll(files.map(file => {
      const url = new URL(file, self.registration.scope);
      url.searchParams.set('rev', revision);
      return new Request(url, {cache:'reload'});
    }));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith(prefix + 'shell-') && k !== shell).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope) || request.headers.has('range')) return;
  const path = request.url.slice(self.registration.scope.length).split('?')[0] || './';
  const clip = /^audio\/[a-z]+\.mp3$/.test(path);
  if (!clip && !files.includes(path)) return;
  event.respondWith((async () => {
    const cache = await caches.open(clip ? recordings : shell);
    const hit = await cache.match(request, {ignoreSearch:!clip});
    if (hit) return hit;
    let result;
    try { result = await fetch(request); }
    catch (error) {
      // An older recording is still usable offline until the new take arrives.
      const previous = clip && await cache.match(request, {ignoreSearch:true});
      if (previous) return previous;
      throw error;
    }
    if (result.ok) {
      try { await cache.put(request, result.clone()); } catch { /* Playback still works if storage is full. */ }
    }
    return result;
  })());
});
