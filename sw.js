// Guarda la página para abrirla sin conexión. Las cotizaciones las guarda index.html.
const CACHE = "real-v1";
const FILES = ["./", "index.html", "manifest.webmanifest", "icon-180.png", "icon-192.png", "icon-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  // En github.io todos tus proyectos comparten origen: borra solo las versiones viejas de esta página.
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith("real-") && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Primero la red, para que los cambios que subas se vean enseguida; si no responde en 3 s, lo guardado.
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const saved = await cache.match(e.request, { ignoreSearch: true });
    const network = fetch(e.request).then(async r => { if (r.ok) await cache.put(e.request, r.clone()); return r; });
    if (!saved) return network;
    network.catch(() => {});
    const wait = new Promise(done => setTimeout(() => done(saved), 3000));
    return Promise.race([network.then(r => (r.ok ? r : saved)).catch(() => saved), wait]);
  })());
});
