"use client";

import { useEffect } from "react";

/** Regista o service worker (só em produção) e guarda já o que esta página carregou */
export default function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker
      .register("/sw.js")
      .then(() => navigator.serviceWorker.ready)
      .then((registration) => {
        const urls = performance
          .getEntriesByType("resource")
          .map((entry) => entry.name)
          .filter((url) => url.startsWith(location.origin));
        registration.active?.postMessage({
          type: "precache",
          urls: [location.pathname, ...urls],
        });
      })
      .catch(() => {
        // sem service worker a app funciona na mesma, só não abre offline
      });
  }, []);

  return null;
}
