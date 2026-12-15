const CACHE = "overlap-v1";

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      const urls = ["./", "./index.html", "./manifest.webmanifest", "./favicon.svg", "./icon-192.png", "./icon-512.png"];
      try {
        const res = await fetch("./index.html", { cache: "reload" });
        if (res.ok) {
          const html = await res.clone().text();
          const assetPattern = /(?:src|href)="(\.\/[^"]+\.(?:js|css))"/g;
          let match = assetPattern.exec(html);
          while (match) {
            if (!urls.includes(match[1])) urls.push(match[1]);
            match = assetPattern.exec(html);
          }
        }
      } catch {
        // Fall back to the basic shell below; runtime caching still fills the cache.
      }
      for (const url of urls) {
        try {
          await cache.add(url);
        } catch {
          // One missing optional file must not stop the service worker from installing.
        }
      }
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    (async () => {
      const hit = await caches.match(req);
      if (hit) return hit;
      try {
        const res = await fetch(req);
        if (res && res.ok) {
          const cache = await caches.open(CACHE);
          await cache.put(req, res.clone());
        }
        return res;
      } catch (error) {
        const fallback = await caches.match("./index.html");
        if (fallback) return fallback;
        throw error;
      }
    })(),
  );
});
