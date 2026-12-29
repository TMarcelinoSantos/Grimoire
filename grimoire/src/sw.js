// Keeps the whole app on the device, so it opens without a network or a server.
// The build fills in VERSION and FILES (see vite.config.ts).
const VERSION = '__VERSION__'
const FILES = ['__FILES__']

// A new version waits until every window of the old one is closed, so an open page never loses its files.
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(VERSION)
      .then((cache) => cache.addAll(FILES.map((file) => new Request(file, { cache: 'no-cache' })))),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(
          names
            .filter((name) => name.startsWith('grimoire-') && name !== VERSION)
            .map((name) => caches.delete(name)),
        ),
      ),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return
  // Every address of the app is the same page; the router reads the rest
  const wanted = request.mode === 'navigate' ? './' : request
  event.respondWith(
    caches
      .open(VERSION)
      .then((cache) => cache.match(wanted, { ignoreVary: true }))
      .then((saved) => saved ?? fetch(request)),
  )
})
