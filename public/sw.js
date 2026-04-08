const CACHE_NAME = 'smart-task-cache-v1';
const ASSETS_TO_CACHE = [
  '/',
  '/index.html',
  '/dashboard.html',
  '/css/style.css',
  '/js/auth.js',
  '/js/main.js',
  '/manifest.json',
  '/icons/icon.svg'
];

// Install event: Cache the essential UI assets
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        return cache.addAll(ASSETS_TO_CACHE);
      })
  );
  self.skipWaiting();
});

// Activate event: Clean up old caches if CACHE_NAME changes
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
  self.clients.claim();
});

// Fetch event: Serve cached stuff immediately (Stale-while-revalidate for assets, Network-first for API)
self.addEventListener('fetch', (event) => {
  const { request } = event;

  // Handle API Requests: Network first, fall back to whatever is cached (if applicable) or fail silently
  if (request.url.includes('/api/')) {
    event.respondWith(
      fetch(request)
        .then(response => {
          // You could optionally cache API responses here if you want offline data
          return response;
        })
        .catch(() => {
          return new Response(JSON.stringify({ 
              message: 'You are currently offline. Background sync pending.' 
          }), { status: 503, headers: { 'Content-Type': 'application/json' } });
        })
    );
    return;
  }

  // Handle UI Assets: Cache first, fall back to network
  event.respondWith(
    caches.match(request)
      .then((response) => {
        // Return cached asset if found
        if (response) {
          return response;
        }
        // Else fetch from network
        return fetch(request);
      })
  );
});
