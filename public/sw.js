const CACHE_VERSION = 'expirymy-v4'
const APP_SHELL_CACHE = `${CACHE_VERSION}-shell`
const STATIC_CACHE = `${CACHE_VERSION}-static`
const APP_SHELL = [
  '/',
  '/manifest.webmanifest',
  '/icon-192.png',
  '/icon-512.png',
  '/icon-maskable.png',
  '/images/expirymy-mark.png',
  '/apple-touch-icon.png',
  '/favicon.ico',
  '/favicon.png',
]

function isStaticAsset(pathname) {
  return (
    pathname.startsWith('/assets/') ||
    pathname.startsWith('/images/') ||
    pathname.startsWith('/tesseract/') ||
    /^\/(?:icon|favicon|apple-touch-icon)/.test(pathname) ||
    pathname === '/manifest.webmanifest'
  )
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const shellCache = await caches.open(APP_SHELL_CACHE)
      const indexResponse = await fetch('/index.html')
      if (!indexResponse.ok) throw new Error(`Unable to precache app shell: ${indexResponse.status}`)

      const html = await indexResponse.clone().text()
      await shellCache.put('/index.html', indexResponse)
      await shellCache.addAll(APP_SHELL)

      const entryAssets = [...html.matchAll(/(?:src|href)=["']([^"']+)["']/g)]
        .map(([, source]) => new URL(source, self.location.origin))
        .filter((url) => url.origin === self.location.origin && url.pathname.startsWith('/assets/'))
        .map((url) => url.href)

      if (entryAssets.length > 0) {
        const staticCache = await caches.open(STATIC_CACHE)
        await staticCache.addAll(entryAssets)
      }

      await self.skipWaiting()
    })(),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith('expirymy-') && ![APP_SHELL_CACHE, STATIC_CACHE].includes(key))
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('message', (event) => {
  if (event.data?.type !== 'CACHE_LOADED_ASSETS' || !Array.isArray(event.data.urls)) return

  event.waitUntil(
    caches.open(STATIC_CACHE).then(async (cache) => {
      const results = await Promise.allSettled(
        event.data.urls.map(async (source) => {
          const url = new URL(source, self.location.origin)
          if (url.origin !== self.location.origin || !isStaticAsset(url.pathname)) return

          const request = new Request(url.href, { credentials: 'same-origin' })
          const response = await fetch(request)
          if (response.ok && response.type === 'basic') {
            await cache.put(request, response)
          }
        }),
      )

      for (const result of results) {
        if (result.status === 'rejected') {
          console.warn('Unable to cache a loaded offline asset:', result.reason)
        }
      }
    }),
  )
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== self.location.origin) return

  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          const response = await fetch(request)
          if (response.ok) return response
          return (await caches.match('/index.html')) || response
        } catch {
          const cachedPage = await caches.match('/index.html')
          if (cachedPage) return cachedPage
          return new Response('You are offline.', {
            status: 503,
            headers: { 'Content-Type': 'text/plain; charset=utf-8' },
          })
        }
      })(),
    )
    return
  }

  if (!isStaticAsset(url.pathname)) return

  event.respondWith(
    caches.open(STATIC_CACHE).then(async (cache) => {
      const cachedResponse = await caches.match(url.href, { ignoreSearch: true, ignoreVary: true })
      try {
        const response = await fetch(request)
        if (response.ok && response.type === 'basic') {
          await cache.put(request, response.clone())
        }
        return response
      } catch (error) {
        if (cachedResponse) return cachedResponse
        const shellCache = await caches.open(APP_SHELL_CACHE)
        const shellResponse = await shellCache.match(request, { ignoreSearch: true })
        if (shellResponse) return shellResponse
        throw error
      }
    }),
  )
})
