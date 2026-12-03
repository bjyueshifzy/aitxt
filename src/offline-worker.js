const { assets, revision } = OFFLINE_EDITION_MANIFEST
const scope = self.registration.scope
const cachePrefix = `juanjian.offline.${scope}|`
const cacheName = `${cachePrefix}${revision}`
const shell = new URL('index.html', scope).href
const readyMarker = new URL('.offline-ready', scope).href
const assetURLs = new Map(assets.map(({ path, integrity }) => [new URL(path, scope).href, integrity]))
let preparing = null

async function isPrepared() {
  if (!(await caches.match(readyMarker, { cacheName }))) return false
  const cache = await caches.open(cacheName)
  const keys = new Set((await cache.keys()).map((request) => request.url))
  return Array.from(assetURLs.keys()).every((url) => keys.has(url))
}

function prepareEdition() {
  if (!preparing) {
    preparing = (async () => {
      if (await isPrepared()) return
      const cache = await caches.open(cacheName)
      const requests = Array.from(assetURLs, ([url, integrity]) => new Request(url, { cache: 'reload', integrity }))
      await cache.addAll(requests)
      await cache.put(readyMarker, new Response(revision))
    })().finally(() => { preparing = null })
  }
  return preparing
}

self.addEventListener('install', (event) => {
  event.waitUntil(prepareEdition())
})

self.addEventListener('activate', (event) => {
  // Waiting for old clients to close keeps their shell and hashed assets together.
  event.waitUntil((async () => {
    const existing = await caches.keys()
    await Promise.all(existing.filter((name) => name.startsWith(cachePrefix) && name !== cacheName).map((name) => caches.delete(name)))
    await self.clients.claim()
  })())
})

self.addEventListener('message', (event) => {
  const reply = event.ports[0]
  if (!reply || !event.source?.url?.startsWith(scope)) return
  if (event.data === 'status') event.waitUntil(isPrepared().then((ready) => reply.postMessage(ready), () => reply.postMessage(false)))
  if (event.data === 'prepare') event.waitUntil(prepareEdition().then(() => reply.postMessage(true), () => reply.postMessage(false)))
})

async function onlineOrCached(request, fallback) {
  const cached = await caches.match(fallback, { cacheName }).catch(() => undefined)
  if (!cached) return fetch(request)

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 3000)
  try {
    const response = await fetch(request, { signal: controller.signal })
    return response.status >= 500 || response.status === 404 ? cached : response
  } catch {
    return cached
  } finally {
    clearTimeout(timer)
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET' || !request.url.startsWith(scope)) return
  if (request.mode === 'navigate') {
    event.respondWith(onlineOrCached(request, shell))
  } else if (assetURLs.has(request.url)) {
    event.respondWith(onlineOrCached(request, request.url))
  }
})
