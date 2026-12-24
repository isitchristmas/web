'use strict';

// This site used to have a service worker that served everything from a cache.
// It's gone, but browsers that installed it keep running it until they're given
// a replacement. This is that replacement: it clears the cache and uninstalls
// itself. Nothing registers it anymore.
//
// Don't delete this file, or returning visitors could be stuck with the old one.

self.addEventListener('install', function() {
  self.skipWaiting();
});

self.addEventListener('activate', function(event) {
  event.waitUntil(
    caches.delete('files').then(function() {
      return self.registration.unregister();
    })
  );
});
