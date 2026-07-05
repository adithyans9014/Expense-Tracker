const CACHE_NAME = 'etpro-cache-v1';
const ASSETS = [
  './',
  './index.html',
  './dashboard.html',
  './styles/variables.css',
  './styles/base.css',
  './styles/components.css',
  './styles/login.css',
  './styles/dashboard.css',
  './styles/charts.css',
  './styles/responsive.css',
  './js/auth.js',
  './js/storage.js',
  './js/app.js',
  './js/ui.js',
  './js/charts.js',
  './js/budget.js',
  './js/recurring.js',
  './js/csv.js',
  './js/settings.js',
  './js/ocr.js',
  './js/currency.js',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './manifest.json'
];

// Install Event
self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('[Service Worker] Pre-caching static assets individually...');
      
      // Cache assets individually so one 404 or block does not fail the entire install
      const cachePromises = ASSETS.map((asset) => {
        return cache.add(asset).catch((err) => {
          console.warn(`[Service Worker] Failed to pre-cache asset: ${asset}`, err);
        });
      });
      
      return Promise.all(cachePromises);
    }).then(() => self.skipWaiting())
  );
});

// Activate Event
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            console.log('[Service Worker] Removing old cache:', key);
            return caches.delete(key);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// Fetch Event (Cache First falling back to Network)
self.addEventListener('fetch', (e) => {
  // Bypass caching for Supabase operations, external API calls, and non-GET requests
  if (
    e.request.url.includes('supabase') || 
    e.request.url.includes('api.com') || 
    e.request.url.includes('jsdelivr') ||
    e.request.url.includes('unpkg') ||
    e.request.method !== 'GET'
  ) {
    return;
  }

  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then((cachedResponse) => {
      if (cachedResponse) {
        return cachedResponse;
      }
      
      return fetch(e.request).then((networkResponse) => {
        // Cache newly fetched assets if they are local static files
        if (networkResponse && networkResponse.status === 200 && networkResponse.type === 'basic') {
          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(e.request, responseToCache);
          });
        }
        return networkResponse;
      }).catch((err) => {
        console.warn('[Service Worker] Fetch failed and asset not in cache:', e.request.url, err);
      });
    })
  );
});
