// Service worker do Centflow: deixa a app abrir sem rede (os dados já vivem no telemóvel)
const CACHE = "centflow-v1";

self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  );
});

// A página manda a lista do que já carregou, para ficar tudo disponível offline logo à primeira
self.addEventListener("message", (event) => {
  if (event.data?.type !== "precache") return;
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => Promise.allSettled(event.data.urls.map((url) => cache.add(url)))),
  );
});

function store(request, response) {
  if (response.ok) {
    const copy = response.clone();
    caches.open(CACHE).then((cache) => cache.put(request, copy));
  }
  return response;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Páginas: rede primeiro (para apanhar versões novas); sem rede, a última guardada
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((res) => store(request, res))
        .catch(() => caches.match(request).then((hit) => hit || caches.match("/"))),
    );
    return;
  }

  // Ficheiros estáticos (o nome muda a cada versão): cache primeiro
  if (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/icons/") ||
    /\.(png|woff2|webmanifest)$/.test(url.pathname)
  ) {
    event.respondWith(
      caches.match(request).then((hit) => hit || fetch(request).then((res) => store(request, res))),
    );
  }
});
