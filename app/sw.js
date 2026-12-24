/* Service worker för Al-Rahma-appen: gör att appen fungerar utan internet.
   Skriven för hand efter MDN:s guide "Caching" för PWA, utan bibliotek.

   Strategier:
   - Sidan, las.js, manifestet och bönetiderna: nätet först, sparad kopia om nätet saknas.
     Då får den som är uppkopplad alltid senaste versionen.
   - Ljud, video och ikoner: sparad kopia först. De sparas första gången de används.
     Ljud och video svarar på Range-förfrågningar (krävs av Safari på iPhone).
   - three.js från jsdelivr (fast version) och Google Fonts: sparad kopia först.

   Byt CACHE när strategierna ändras, så rensas gamla sparade filer. Vanliga ändringar
   i index.html kräver inget byte, eftersom sidan alltid hämtas från nätet först. */
const CACHE = "alrahma-v1";
const KARNA = ["./", "index.html", "las.js", "manifest.webmanifest", "ikon/192.png", "ikon/apple-touch-icon.png"];
const EXTERNA = ["https://cdn.jsdelivr.net/npm/three@0.128.0/", "https://fonts.googleapis.com/", "https://fonts.gstatic.com/"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(KARNA)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((nycklar) => Promise.all(nycklar.filter((k) => k.startsWith("alrahma-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

async function natetForst(req) {
  const cache = await caches.open(CACHE);
  try {
    const svar = await fetch(req);
    if (svar.ok) cache.put(req, svar.clone());
    return svar;
  } catch (fel) {
    const sparad = await cache.match(req, { ignoreSearch: true });
    if (sparad) return sparad;
    if (req.mode === "navigate") {
      const sida = await cache.match("index.html");
      if (sida) return sida;
    }
    return Response.error();
  }
}

async function sparatForst(req) {
  const cache = await caches.open(CACHE);
  const sparad = await cache.match(req);
  if (sparad) return sparad;
  try {
    const svar = await fetch(req);
    if (svar.ok || svar.type === "opaque") cache.put(req, svar.clone());
    return svar;
  } catch (fel) {
    return Response.error();
  }
}

/* Ljud och video: spara hela filen en gång och svara sedan med den del som efterfrågas. */
async function media(req) {
  const cache = await caches.open(CACHE);
  const url = req.url;
  let hel = await cache.match(url);
  if (!hel) {
    try {
      const svar = await fetch(url);
      if (!svar.ok || svar.status !== 200) return fetch(req);
      await cache.put(url, svar.clone());
      hel = svar;
    } catch (fel) {
      return Response.error();
    }
  }
  const range = req.headers.get("range");
  if (!range) return hel;
  const data = await hel.arrayBuffer();
  const m = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
  const total = data.byteLength;
  let start = m && m[1] !== "" ? Number(m[1]) : 0;
  let slut = m && m[2] !== "" ? Number(m[2]) : total - 1;
  if (m && m[1] === "" && m[2] !== "") { start = Math.max(0, total - Number(m[2])); slut = total - 1; }
  if (!m || start >= total || start > slut) {
    return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${total}` } });
  }
  slut = Math.min(slut, total - 1);
  return new Response(data.slice(start, slut + 1), {
    status: 206,
    headers: {
      "Content-Type": hel.headers.get("Content-Type") || "application/octet-stream",
      "Content-Range": `bytes ${start}-${slut}/${total}`,
      "Content-Length": String(slut - start + 1),
      "Accept-Ranges": "bytes",
    },
  });
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  if (url.origin === self.location.origin) {
    if (!url.pathname.startsWith(new URL("./", self.location).pathname)) return;
    if (/\.(mp3|mp4)$/i.test(url.pathname)) return e.respondWith(media(req));
    if (/\/ikon\//.test(url.pathname)) return e.respondWith(sparatForst(req));
    return e.respondWith(natetForst(req));
  }
  if (EXTERNA.some((p) => req.url.startsWith(p))) return e.respondWith(sparatForst(req));
});
