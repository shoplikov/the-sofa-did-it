/* sw.js: offline support for The Sofa Did It.
 *
 * Online, the network always wins, so nobody is ever served old code:
 * every same-origin GET is fetched afresh (revalidated with the server) and
 * the copy in the cache is replaced. The cache is read only when the network
 * fails, or stays silent for longer than SLOW_MS while a copy is on hand.
 *
 * All addresses are relative to this file, so the site works from any
 * sub-path. Nothing from another origin is ever handled or stored.
 *
 * A person's file travels in the page address after the "#". That part, and
 * any query, is removed before anything is filed in the cache, so the cache
 * never holds a copy of anybody's file.
 */
'use strict';

const VERSION = '2026-12-27.12';                       // change on any release: old caches are deleted
const SCOPE = new URL('./', self.location.href);      // the folder this file is served from
const PREFIX = 'sofa-did-it::' + SCOPE.pathname + '::';
const CACHE = PREFIX + VERSION;
const SLOW_MS = 4000;

const SHELL = [
  './',
  'index.html',
  'style.css',
  'r2-a.css',
  'r2-b.css',
  'r2-c.css',
  'app.js',
  'cards.js',
  'sources.js',
  'file.js',
  'manifest.webmanifest',
  'fonts/courier-prime-latin-400-normal.woff2',
  'fonts/courier-prime-latin-400-italic.woff2',
  'fonts/courier-prime-latin-700-normal.woff2',
  'fonts/barlow-condensed-latin-600-normal.woff2',
  'fonts/barlow-condensed-latin-700-normal.woff2',
  'icons/favicon.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'icons/apple-touch-icon.png'
];

// the address a response is filed under: no fragment, no query
function plain(href) {
  const u = new URL(href);
  u.hash = '';
  u.search = '';
  return u.href;
}

function storable(response) {
  return !!response && response.ok && response.type === 'basic';
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // one by one, so that a single missing file cannot stop the rest from being kept
    await Promise.all(SHELL.map(async path => {
      const url = new URL(path, SCOPE).href;
      try {
        const response = await fetch(new Request(url, { cache: 'reload', credentials: 'same-origin' }));
        if (storable(response)) await cache.put(url, response);
      } catch (e) { /* offline during install: the fetch handler fills the cache later */ }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(n => n.startsWith(PREFIX) && n !== CACHE).map(n => caches.delete(n)));
    // belt and braces: nothing filed under an address that carries a file survives an update
    const cache = await caches.open(CACHE);
    const kept = await cache.keys();
    await Promise.all(kept.filter(r => r.url.includes('f=') || r.url.includes('#')).map(r => cache.delete(r)));
    await self.clients.claim();
  })());
});

async function fromCache(request) {
  const cache = await caches.open(CACHE);
  let hit = await cache.match(plain(request.url));
  if (!hit && request.mode === 'navigate') {
    hit = (await cache.match(new URL('./', SCOPE).href)) || (await cache.match(new URL('index.html', SCOPE).href));
  }
  return hit || null;
}

async function fromNetwork(request) {
  // 'no-cache' makes the browser check with the server instead of trusting its own HTTP cache
  const response = await fetch(request, { cache: 'no-cache' });
  if (storable(response)) {
    const copy = response.clone();
    caches.open(CACHE).then(cache => cache.put(plain(request.url), copy)).catch(() => { });
  }
  return response;
}

async function networkFirst(request) {
  const network = fromNetwork(request);
  const slow = new Promise(resolve => setTimeout(resolve, SLOW_MS, 'slow'));
  try {
    const first = await Promise.race([network, slow]);
    if (first !== 'slow') return first;
    network.catch(() => { });                         // keeps running and refreshes the cache if it ever answers
    return (await fromCache(request)) || await network;
  } catch (err) {
    const hit = await fromCache(request);
    if (hit) return hit;
    throw err;
  }
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  let url;
  try { url = new URL(request.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;          // never touch another origin
  if (!url.pathname.startsWith(SCOPE.pathname)) return;     // nor anything outside this folder
  if (request.headers.has('range')) return;
  if (request.cache === 'only-if-cached' && request.mode !== 'same-origin') return;
  event.respondWith(networkFirst(request));
});
