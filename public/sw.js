// Retires the service worker the old Next.js build registered at this path.
//
// That build shipped a Workbox worker precaching /_next/* chunks that no longer
// exist. Nothing registers a worker now, but a browser that installed the old
// one keeps running it until this URL serves a replacement — deleting the file
// is not enough, because a failed update leaves the old worker in charge. So
// this one clears the caches it left behind and unregisters itself.
//
// Safe to delete once old installs have had time to pick it up.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) await caches.delete(key);
      await self.registration.unregister();
    })(),
  );
});
