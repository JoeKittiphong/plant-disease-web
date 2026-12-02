const prefix = 'leaf-scan:' + self.registration.scope + ':'
const cacheName = prefix + '__VERSION__'
const scope = new URL(self.registration.scope)
const index = new URL('index.html', scope).href
const assets = new Set(__FILES__.map(file => new URL(file, scope).href))
const shell = __SHELL__.map(file => new URL(file, scope).href)
const pending = new Map()
let warming

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache =>
    cache.addAll(shell.map(url => new Request(url, { cache: 'reload' })))))
})

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(prefix) && key !== cacheName) await caches.delete(key)
    }
    await self.clients.claim()
  })())
})

async function cachedAsset(url, priority = 'auto') {
  const cache = await caches.open(cacheName)
  const cached = await cache.match(url)
  if (cached) return cached
  if (!pending.has(url)) {
    pending.set(url, (async () => {
      const response = await fetch(new Request(url, { cache: 'reload', priority }))
      if (response.ok) await cache.put(url, response.clone())
      return response
    })().finally(() => pending.delete(url)))
  }
  return (await pending.get(url)).clone()
}

async function warmCache() {
  const cache = await caches.open(cacheName)
  const cached = new Set((await cache.keys()).map(request => request.url))
  const missing = [...assets].filter(url => !cached.has(url))
  for (let offset = 0; offset < missing.length; offset += 3) {
    await Promise.all(missing.slice(offset, offset + 3).map(async url => {
      if (!(await cachedAsset(url, 'low')).ok) throw new Error('Could not cache ' + url)
    }))
  }
}

self.addEventListener('message', event => {
  if (event.data?.type !== 'cache-offline' || !event.ports[0]) return
  const port = event.ports[0]
  warming ??= warmCache().finally(() => { warming = undefined })
  event.waitUntil(warming.then(() => port.postMessage({ ready: true }),
    () => port.postMessage({ ready: false })))
})

self.addEventListener('fetch', event => {
  const request = event.request
  if (request.method !== 'GET' || !request.url.startsWith(scope.href)) return
  if (request.mode === 'navigate') {
    event.respondWith(caches.open(cacheName).then(async cache => await cache.match(index) ?? fetch(request)))
  } else if (assets.has(request.url)) {
    event.respondWith(cachedAsset(request.url))
  }
})
