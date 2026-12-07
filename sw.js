const CACHE_NAME = 'budgetctrl-v2';
const ASSETS = [
  './',
  './index.html',
  './debts.html',
  './budget.html',
  './recurring.html',
  './goals.html',
  './settings.html',
  './css/style.css',
  './js/utils.js',
  './js/db.js',
  './js/nav.js',
  './js/transactions.js',
  './js/debts.js',
  './js/budget.js',
  './js/recurring.js',
  './js/goals.js',
  './js/settings.js',
  './js/dashboard.js',
  'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

function isHtmlOrJs(request) {
  if (request.mode === 'navigate' || request.destination === 'document' || request.destination === 'script') {
    return true;
  }
  const path = new URL(request.url).pathname;
  return path.endsWith('.html') || path.endsWith('.js');
}

async function store(request, response) {
  try {
    if (!response || !response.ok || response.redirected || request.method !== 'GET') return;
    if (new URL(request.url).origin !== self.location.origin) return;
    const cache = await caches.open(CACHE_NAME);
    await cache.put(request, response.clone());
  } catch (e) {}
}

async function networkFirst(request) {
  try {
    const response = await fetch(request);
    await store(request, response);
    return response;
  } catch (err) {
    const cached = await caches.match(request);
    if (cached) return cached;
    if (request.mode === 'navigate') {
      const fallback = await caches.match('./index.html');
      if (fallback) return fallback;
    }
    throw err;
  }
}

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  await store(request, response);
  return response;
}

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const handler = isHtmlOrJs(event.request) ? networkFirst : cacheFirst;
  event.respondWith(handler(event.request));
});
