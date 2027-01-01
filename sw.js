// Service worker of my-harness. Generated into dist/ by vite.pwa.ts, which fills in the two values below.
// It keeps the app's own files so the app starts without a network, once it has been opened online one time.
// Big files that are only needed for some models are kept the first time they are fetched, and are then there offline too.
// It never touches requests to other sites (the model server, Hugging Face, CDNs): they go straight to the network.
// Nor the downloads of the runner (downloads/, published next to the app): a link to one must get the file, not the app.
//
// Updates: a new version takes over as soon as it is installed (skipWaiting + claim). Waiting for every tab to close does not work
// for an installed app: on a phone it is never really closed. The page hears about the change (`controllerchange`, see
// ui/utils/updates.ts) and reloads when that loses nothing, or offers a button. A page that is still open keeps running the old
// files, so the cache of the version before this one is kept too, and a request that the new cache cannot answer is answered from it.

const VERSION = '03c9211aa3dd';
const PRECACHE = [
  "./",
  "assets/__vite-browser-external-hpEG4Otb.js",
  "assets/common-BQxcST7S.js",
  "assets/dist-BS735bOd.js",
  "assets/dist-CMkdFEvM.js",
  "assets/docx-preview-B1eVnsJm.js",
  "assets/gif.worker-ghT3JTZR.js",
  "assets/index-BMGUii6I.js",
  "assets/index-DDkL2Q07.css",
  "assets/jszip.min-B_HNS8RZ.js",
  "assets/lib-dOzGZ1o9.js",
  "assets/lib-wuemNFIu.js",
  "assets/pdfjs-CiNL_6fV.js",
  "assets/pdfjs-decoders-D5l5So8e.js",
  "assets/pdfjs-jbig2-usAkqJnP.js",
  "assets/pdfjs-jbig2_nowasm_fallback-B7tuqzhq.js",
  "assets/pdfjs-openjpeg-RrvF9iki.js",
  "assets/pdfjs-openjpeg_nowasm_fallback-ChNsWnvb.js",
  "assets/pdfjs-rolldown-runtime-DAOLzMPX.js",
  "assets/speech.worker-CUFptIMv.js",
  "assets/src-C-pHd0OW.js",
  "assets/src-cxxloeZi.js",
  "assets/transformers-chat.worker-CufZiNiV.js",
  "assets/transformers.web-CpmXxKSi.js",
  "assets/tree-sitter-c-sharp-By7IL2zh.wasm",
  "assets/tree-sitter-css-UR1ll_wC.wasm",
  "assets/tree-sitter-html-4qiYmJng.wasm",
  "assets/tree-sitter-javascript-BIQS8cIx.wasm",
  "assets/tree-sitter-python-BlcJAWGl.wasm",
  "assets/tree-sitter-qKYAACSa.wasm",
  "assets/tree-sitter-tsx-DFihddBo.wasm",
  "assets/tree-sitter-typescript-BQpamM5l.wasm",
  "assets/xlsx-BN1j4uYL.js",
  "favicon-done.svg",
  "favicon-working.svg",
  "favicon.svg",
  "icons/apple-touch-icon.png",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/icon-maskable-512.png",
  "index.html",
  "manifest.webmanifest"
];
const PREFIX = 'my-harness-';
const CACHE = `${PREFIX}${VERSION}`;
const scope = self.registration.scope;
const STAMP = new URL('__installed', scope).href; // a marker in every cache: when it was filled, to tell the newest ones apart
const HASHED = /^assets\//; // Vite puts a hash of the content in these names: the same name in an older version is the same file

const olderCaches = async () => {
  const names = (await caches.keys()).filter((n) => n.startsWith(PREFIX) && n !== CACHE);
  return Promise.all(names.map((n) => caches.open(n)));
};

const firstMatch = async (list, request, options) => {
  for (const cache of list) {
    const hit = await cache.match(request, options);
    if (hit) return hit;
  }
  return undefined;
};

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      const older = await olderCaches();
      await Promise.all(
        PRECACHE.map(async (file) => {
          const url = new URL(file, scope).href;
          // an unchanged file is copied from the older version instead of being downloaded again: an update only fetches what changed
          const same = HASHED.test(file) ? await firstMatch(older, url) : undefined;
          if (same) return cache.put(url, same);
          const response = await fetch(new Request(url, { cache: 'reload' }));
          if (!response.ok) throw new Error(`${url}: ${response.status}`);
          return cache.put(url, response);
        }),
      );
      await cache.put(STAMP, new Response(String(Date.now())));
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      // keep this version and the newest one before it; the rest is of no use to any page
      const others = [];
      for (const name of await caches.keys()) {
        if (!name.startsWith(PREFIX) || name === CACHE) continue;
        const stamp = await (await caches.open(name)).match(STAMP);
        others.push({ name, at: stamp ? Number(await stamp.text()) || 0 : 0 });
      }
      others.sort((a, b) => b.at - a.at);
      await Promise.all(others.slice(1).map((c) => caches.delete(c.name)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith(new URL('downloads/', scope).pathname)) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      const navigating = request.mode === 'navigate';
      const options = { ignoreSearch: navigating };
      // a page is never taken from an older version: only the files that a page of that version still asks for
      const hit = (await cache.match(request, options)) ?? (navigating ? undefined : await firstMatch(await olderCaches(), request, options));
      if (hit) return hit;
      if (navigating) {
        const page = await cache.match(new URL('index.html', scope));
        if (page) return page;
      }
      const response = await fetch(request);
      if (response.ok && response.status === 200 && !navigating) cache.put(request, response.clone()).catch(() => {});
      return response;
    })(),
  );
});
