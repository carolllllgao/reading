// Service worker for the home-screen app.
//
// The whole point: tapping the icon must show today's build, not the one that
// was cached when the icon was added. So every same-origin GET is revalidated
// with the server (`cache: no-cache` sends If-None-Match; an unchanged file
// comes back as 304 and costs almost nothing). The copy in the cache is only
// used when the network is gone.
const CACHE = 'read-shell-v1'

self.addEventListener('install', () => self.skipWaiting())

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys()
    await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', (e) => {
  const req = e.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.origin !== self.location.origin) return

  e.respondWith((async () => {
    try {
      const fresh = await fetch(req, { cache: 'no-cache' })
      if (fresh && fresh.ok) {
        const copy = fresh.clone()
        const c = await caches.open(CACHE)
        c.put(req, copy)
      }
      return fresh
    } catch {
      const hit = await caches.match(req)
      if (hit) return hit
      return new Response('Offline', { status: 503, headers: { 'content-type': 'text/plain' } })
    }
  })())
})
