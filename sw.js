// Charlas SSO - MDD: permite instalar la app y abrirla aunque no haya señal.
const CACHE = "charlas-mdd-v62";
const BASE = ["./", "./index.html", "./manifest.webmanifest", "./iconos/icon-192.png", "./iconos/icon-512.png", "./iconos/apple-touch-icon.png", "./portada.png", "./iconos/icon-maskable-512.png", "./fondos/v0.jpg", "./paginas/hojas1.js", "./paginas/hojas2.js", "./paginas/hojas3.js", "./plantilla/minuta-1.jpg", "./plantilla/minuta-2.jpg"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(BASE)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  const propio = url.origin === self.location.origin;
  const libreria = /cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/.test(url.host);
  if (!propio && !libreria) return; // Google Sheets, Supabase, etc. van directo a internet
  if (propio) {
    // Primero internet (para recibir cambios), si no hay señal usa lo guardado
    e.respondWith(fetch(req, { cache: "no-cache" }).then(r => { const c = r.clone(); caches.open(CACHE).then(x => x.put(req, c)); return r; })
      .catch(() => caches.match(req).then(r => r || caches.match("./index.html"))));
  } else {
    // Librerías: lo guardado primero
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => { const c = res.clone(); caches.open(CACHE).then(x => x.put(req, c)); return res; })));
  }
});
