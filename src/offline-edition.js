const scope = new URL(import.meta.env.BASE_URL, window.location.href).href
const workerURL = new URL('offline-worker.js', scope).href
const cachePrefix = `juanjian.offline.${scope}|`

export const offlineSupported = import.meta.env.PROD && window.isSecureContext && 'serviceWorker' in navigator && 'caches' in window
export const offlineUpdateChannel = `juanjian.offline-updates.${scope}`

function askWorker(worker, request, timeout) {
  return new Promise((resolve) => {
    const channel = new MessageChannel()
    const finish = (ready) => {
      window.clearTimeout(timer)
      channel.port1.close()
      resolve(ready)
    }
    const timer = window.setTimeout(() => finish(false), timeout)
    channel.port1.onmessage = (event) => finish(event.data === true)

    try {
      worker.postMessage(request, [channel.port2])
    } catch {
      finish(false)
    }
  })
}

function waitUntilActive(worker) {
  if (worker.state === 'activated') return Promise.resolve()
  return new Promise((resolve, reject) => {
    function finish(callback) {
      window.clearTimeout(timer)
      worker.removeEventListener('statechange', onStateChange)
      callback()
    }

    function onStateChange() {
      if (worker.state === 'activated') finish(resolve)
      if (worker.state === 'redundant') finish(reject)
    }

    const timer = window.setTimeout(() => finish(reject), 45_000)
    worker.addEventListener('statechange', onStateChange)
    onStateChange()
  })
}

function managedRegistration(registration) {
  const worker = registration?.active ?? registration?.waiting ?? registration?.installing
  return registration?.scope === scope && worker?.scriptURL === workerURL
}

export async function offlineReady() {
  const registration = await navigator.serviceWorker.getRegistration(scope)
  return Boolean(managedRegistration(registration) && registration.active && await askWorker(registration.active, 'status', 2500))
}

export async function downloadOfflineEdition() {
  const current = await navigator.serviceWorker.getRegistration(scope)
  if (current?.scope === scope && !managedRegistration(current)) throw new Error('This scope already has a different service worker')

  const registration = await navigator.serviceWorker.register(workerURL, { scope, updateViaCache: 'none' })
  const worker = registration.active ?? registration.installing ?? registration.waiting
  if (!worker) throw new Error('Offline worker is unavailable')
  await waitUntilActive(worker)
  if (!await askWorker(worker, 'prepare', 45_000)) throw new Error('Offline edition could not be saved')
}

export async function removeOfflineEdition() {
  const registration = await navigator.serviceWorker.getRegistration(scope)
  if (managedRegistration(registration)) await registration.unregister()
  const keys = await caches.keys()
  await Promise.all(keys.filter((key) => key.startsWith(cachePrefix)).map((key) => caches.delete(key)))
}
