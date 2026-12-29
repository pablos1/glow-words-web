// Keeps a copy of the app on the device, so it still opens when the computer serving it is off.
const cacheName = "glow-words";
const core = [
  "./", "style.css", "app.js", "game.js", "words.js", "board.js", "sound.js", "audio/versions.js", "manifest.webmanifest",
  "icon-180.png", "icon-192.png", "icon-512.png", "fonts/Andika-Regular.woff2", "fonts/Andika-Bold.woff2",
];
const patience = 2500; // ms to wait for the computer before using the copy
let awayUntil = 0;

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(caches.open(cacheName).then((cache) => cache.addAll(core.map((url) => new Request(url, { cache: "no-cache" })))));
});
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || new URL(request.url).origin !== location.origin) return;
  // A sound's address changes with the recording, so a stored one needs no check.
  if (new URL(request.url).pathname.endsWith(".mp3")) return event.respondWith(stored(request));
  const fresh = refresh(request);
  event.waitUntil(fresh.catch(() => {}));
  event.respondWith(answer(request, fresh));
});

async function stored(request) {
  return (await caches.match(request.url, { cacheName })) ?? refresh(request);
}

async function refresh(request) {
  const response = await fetch(request.url, { cache: "no-cache" });
  if (response.ok) await (await caches.open(cacheName)).put(request.url, response.clone());
  return response;
}

async function answer(request, fresh) {
  const copy = await caches.match(request.url, { cacheName });
  if (!copy) return fresh;
  // Fonts hardly ever change, so they come from the copy and update for next time.
  if (/\.woff2$/.test(request.url) || Date.now() < awayUntil) return copy;
  const slow = new Promise((resolve) => setTimeout(resolve, patience));
  const response = await Promise.race([fresh.catch(() => null), slow]);
  if (response?.ok) return response;
  awayUntil = Date.now() + 30_000; // don't wait again for every other file
  return copy;
}
