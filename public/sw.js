const DB_NAME = "dm-optimized-images";
const STORE = "images";
const DB_VERSION = 1;

function openDb() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function readEntry(key) {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, "readonly");
      const request = tx.objectStore(STORE).get(key);
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error);
    });
  } catch {
    return null;
  }
}

function imageKey(request) {
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return null;
  if (url.pathname === "/_next/image") {
    const inner = url.searchParams.get("url");
    if (!inner) return null;
    try {
      const resolved = new URL(inner, self.location.origin);
      return resolved.origin === self.location.origin ? resolved.pathname : null;
    } catch {
      return null;
    }
  }
  return url.pathname;
}

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  if (!url.pathname.startsWith("/images/") && url.pathname !== "/_next/image") return;

  const key = imageKey(event.request);
  if (!key) return;

  event.respondWith(
    (async () => {
      const entry = await readEntry(key);
      if (entry && entry.blob) {
        return new Response(entry.blob, {
          headers: {
            "Content-Type": entry.type || "image/webp",
            "Cache-Control": "public, max-age=31536000, immutable",
            "X-DigitalMart-Optimized": "1",
          },
        });
      }
      return fetch(event.request);
    })()
  );
});
