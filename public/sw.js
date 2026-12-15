const cacheName = 'overlap-v3'
const index = new URL('./index.html', self.registration.scope).href
self.addEventListener('install', event => {
  self.skipWaiting()
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName)
    const page = await fetch(index, { cache: 'reload' })
    const html = await page.clone().text()
    const assets = Array.from(html.matchAll(/(?:src|href)="([^" ]+\.(?:js|css|svg|webmanifest))"/g), m => new URL(m[1], index).href)
    await cache.addAll([...assets, './icon-192.png', './icon-512.png'])
    await cache.put(index, page)
  })())
})
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()))
self.addEventListener('fetch', event => {
  const req = event.request
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return
  event.respondWith((async () => {
    const cached = await caches.match(req.mode === 'navigate' ? index : req, { cacheName, ignoreVary: new URL(req.url).pathname.includes('/assets/') })
    if (cached) return cached
    try {
      const result = await fetch(req)
      const cache = await caches.open(cacheName)
      if (result.ok) await cache.put(req, result.clone())
      return result
    } catch {
      return caches.match(index)
    }
  })())
})
