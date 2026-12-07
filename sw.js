// Offline support. Cache-first for every app file.
//
// Design goal: once installed, the app keeps working even if the site later
// disappears (Pages unpublished, repo made private, 404s everywhere).
//  - Nothing here ever unregisters the worker or deletes the current cache.
//  - A new version only takes over after ALL of its files downloaded successfully
//    (cache.addAll is all-or-nothing). If an update fetch fails or 404s, the
//    install fails and the previous worker and cache stay in charge.
//  - Old caches are removed only on activate, i.e. after a complete new cache exists.
//
// Bump VERSION whenever any file in APP_FILES changes.

const VERSION = 'v3';
const CACHE_PREFIX = 'piano-note-flashcards-';
const CACHE = CACHE_PREFIX + VERSION;

const APP_FILES = [
  './',
  'index.html',
  'manifest.json',
  'css/app.css',
  'js/app.js',
  'js/session.js',
  'js/staff.js',
  'js/theory.js',
  'js/glyphs.js',
  'icons/icon-180.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(APP_FILES.map((url) => new Request(url, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(names.filter((name) => name.startsWith(CACHE_PREFIX) && name !== CACHE).map((name) => caches.delete(name))),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  if (new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(respond(request));
});

async function respond(request) {
  const cache = await caches.open(CACHE);

  // Any page navigation inside the scope gets the cached app shell.
  if (request.mode === 'navigate') {
    const shell = (await cache.match('index.html')) || (await cache.match('./'));
    if (shell) return shell;
  }

  const cached = await cache.match(request, { ignoreSearch: true });
  if (cached) return cached;

  // Not one of ours (or the cache was evicted by the browser): try the network,
  // and fall back to the shell for navigations rather than showing an error page.
  try {
    return await fetch(request);
  } catch (error) {
    if (request.mode === 'navigate') {
      const shell = await caches.match('index.html', { ignoreSearch: true });
      if (shell) return shell;
    }
    throw error;
  }
}
