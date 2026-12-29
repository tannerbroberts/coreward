const CACHE = 'coreward-v1'

const store = async (request, response) => {
  if (response.ok) {
    const cache = await caches.open(CACHE)
    await cache.put(request, response.clone())
  }
  return response
}

const fromNetworkFirst = async (request) => {
  try {
    return await store(request, await fetch(request))
  } catch {
    return (await caches.match(request, { ignoreSearch: true, ignoreVary: true })) ?? Response.error()
  }
}

const fromCacheFirst = async (request) => (await caches.match(request, { ignoreVary: true })) ?? store(request, await fetch(request))

const precache = async () => {
  const cache = await caches.open(CACHE)
  const files = await (await fetch('/precache.json', { cache: 'no-store' })).json()
  await cache.addAll(files)
}

self.addEventListener('install', (event) => {
  self.skipWaiting()
  event.waitUntil(precache())
})
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()))
self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== self.location.origin) return
  event.respondWith(url.pathname.startsWith('/assets/') ? fromCacheFirst(request) : fromNetworkFirst(request))
})
