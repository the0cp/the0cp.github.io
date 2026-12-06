importScripts('./assets/js/data/swconf.js');

const { purge, interceptor, cacheName } = swconf;
const siteCaches = /^chirpy-\d+$/;

function isCacheable(url) {
  const requestUrl = new URL(url);
  if (requestUrl.protocol !== 'http:' && requestUrl.protocol !== 'https:') {
    return false;
  }

  const host = requestUrl.hostname;
  const excludedHost = interceptor.hosts?.some((domain) => host === domain || host.endsWith(`.${domain}`));
  return !excludedHost &&
    !interceptor.paths.some((path) => requestUrl.pathname.startsWith(path));
}

async function getSiteCacheNames() {
  const keys = await caches.keys();
  return keys.filter((key) => siteCaches.test(key)).sort().reverse();
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    if (!purge) {
      const cache = await caches.open(cacheName);
      const resources = swconf.resources.map((url) => new Request(url, { cache: 'reload' }));
      await cache.addAll(resources);
    }

    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await getSiteCacheNames();
    // Keep one earlier release so previously visited pages can still open offline.
    const previous = keys.find((key) => key !== cacheName);
    const expired = purge ? keys : keys.filter((key) => key !== cacheName && key !== previous);
    await Promise.all(expired.map((key) => caches.delete(key)));
  })());
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (purge || request.method !== 'GET' || request.headers.has('range') || !isCacheable(request.url)) {
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    const isPage = request.mode === 'navigate' ||
      (request.mode === 'same-origin' && request.headers.get('accept') === 'text/html');
    if (!isPage) {
      const cached = await cache.match(request);
      if (cached) {
        return cached;
      }
    }

    try {
      // Both full and in-page navigations revalidate online and fall back to the offline cache.
      const response = isPage ? await fetch(request, { cache: 'no-cache' }) : await fetch(request);
      if (response.ok || response.type === 'opaque') {
        event.waitUntil(cache.put(request, response.clone()).catch((error) => {
          console.warn('Could not cache ' + request.url, error);
        }));
      }
      return response;
    } catch (networkError) {
      for (const name of await getSiteCacheNames()) {
        const cached = await caches.match(request, { cacheName: name });
        if (cached) {
          return cached;
        }
      }
      throw networkError;
    }
  })());
});
