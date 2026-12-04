const { assets, revision } = {"assets":[{"path":"art/camellia-small.webp","integrity":"sha256-FgZHhvYCACCVJx1jNwDqJB3SRSDDdFiFZgQdob4GyEg="},{"path":"art/camellia.webp","integrity":"sha256-aq/PeyPsib5wM8OJDLfRFYlljIY2XnfZYcq/ybdAGfY="},{"path":"art/island-small.webp","integrity":"sha256-7rb9tUDqa2RfuoeVnqnGQquqvjvrWv4hnARm/EpFCxY="},{"path":"art/island.webp","integrity":"sha256-h4UsIQFlau93ANE39ZSnuDZN12EufZBQ616pKas3oFI="},{"path":"art/mist-hero-mobile.webp","integrity":"sha256-TM1iy9g0NmuCTpBhbuDywPGYkAls6hy11t/P8z5vBls="},{"path":"art/mist-hero.webp","integrity":"sha256-2Ojfk2Qq4vXKRXpkqnGuuCqJAMZFueDCba9Jazvcztw="},{"path":"art/mist-small.webp","integrity":"sha256-R+wnFBqm+TurFXqTaOSxKSsr1KYjEwED1IZppxaQbco="},{"path":"art/mist.webp","integrity":"sha256-kaH07pS3lYsv770p3qPSAESablvGlDouAf+DPjv+qHc="},{"path":"art/orbit-small.webp","integrity":"sha256-jhWPntidcXOpZsdigZEqKt8xFCfieHYdXxhOFUvbMyE="},{"path":"art/orbit.webp","integrity":"sha256-d13KFNcUkUUoFIcXl6MoJA8W1Dg1QbLvUE/8re4uRvQ="},{"path":"art/platform-small.webp","integrity":"sha256-+sNkMUy6cLSVwXiMMyervyahXzpcBlsiOGj3xAY8/RE="},{"path":"art/platform.webp","integrity":"sha256-UdncaBJOsN8dPMFrgx3dB2JnIIOIIzS9ViOFLrNf+Rs="},{"path":"art/river-small.webp","integrity":"sha256-MfLg6TL8jtBQNsZMS3XErNYEyC7frfLlBa6Br5s9Ll4="},{"path":"art/river.webp","integrity":"sha256-LFaZmbXRMe7z41z2gSC+HM+zdqSFdC/VycMJukcpmRM="},{"path":"assets/AdminApp-BbCc39xZ.css","integrity":"sha256-V0E3QAvbHh2B44HEiJjfwF1z2eK4/HSuFKub2FdBkaI="},{"path":"assets/AdminApp-D4SYi6F-.js","integrity":"sha256-1POSn+iuh+fkl1iyfbW/ZWFm0KHs7F9GcOBqfP+hxNA="},{"path":"assets/import-book-ZiImHzt9.js","integrity":"sha256-BZ2F1uBMzaGV7n3RHfLBgDVou7L0OuqOvorRR9+oXX0="},{"path":"assets/index-CVak4g7C.js","integrity":"sha256-F8aSD8duqGFGXnAql+4bcfUrfopXeHUXQGWs7vpdHZw="},{"path":"assets/index-C_JMzxZo.css","integrity":"sha256-exmu3AR2BAOb/CrHj8LVlQ2BsmjfCF4idZs+1/Gez9s="},{"path":"favicon.svg","integrity":"sha256-NIdBuCGNn48HLPh+ufIQEClMGKXzvv/UiHsKzPWNQM4="},{"path":"index.html","integrity":"sha256-UgUeHp0S1b6jJMJPfKpn0Vag7T78brSRt1UAV8DqbA8="}],"revision":"074b4182f33d2e82"}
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
