const CACHE = "order-cocacola-pwa-v2";
const CORE = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith("order-cocacola-") && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Ambil dari internet dulu agar pembaruan langsung masuk.
// Kalau offline atau lebih dari 3 detik, pakai salinan tersimpan.
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  const net = fetch(req, { cache: "no-cache" }).then(async res => {
    if (res.ok) await (await caches.open(CACHE)).put(req, res.clone());
    return res;
  });
  e.waitUntil(net.catch(() => {}));
  const saved = () => caches.match(req, { ignoreSearch: true })
    .then(r => r || (req.mode === "navigate" ? caches.match("./index.html") : undefined));
  const slow = new Promise(ok => setTimeout(ok, 3000)).then(saved);
  e.respondWith(
    Promise.race([net, slow.then(r => r || net)])
      .catch(() => saved().then(r => r || Response.error()))
  );
});
