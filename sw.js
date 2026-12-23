// GitHub Pages project scope. Bump the shell revision when shipping asset changes.
const shell = 'bm-portfolio-shell-22';
const assets = ['index.html', 'assistant/inter.woff2', 'assistant/style.css',
  'assistant/projects.js', 'assistant/evidence.js', 'assistant/search.js', 'assistant/flow.js', 'assistant/ui.js',
  'assistant/engine.js', 'assistant/generate.js', 'assistant/conversation.js', 'assistant/model/tokenizers.mjs', 'assistant/model/ort.mjs', 'Biswajit Mohapatra - AI Engineer AI FDE.pdf'];
const absolute = path => new URL(path, self.registration.scope).href;
const paths = new Set(assets.map(absolute));
self.addEventListener('install', event => event.waitUntil(
  caches.open(shell).then(cache => cache.addAll(assets.map(absolute))).then(() => self.skipWaiting())
));
self.addEventListener('activate', event => event.waitUntil((async () => {
  for (const key of await caches.keys()) {
    if (key.startsWith('bm-portfolio-shell-') && key !== shell) await caches.delete(key);
  }
  await self.clients.claim();
})()));
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  url.search = url.hash = '';
  const key = url.href === self.registration.scope ? absolute('index.html') : url.href;
  if (!paths.has(key)) return;
  // Prefer the current published page. The local backup covers offline reloads.
  event.respondWith((async () => {
    const cache = await caches.open(shell);
    try {
      const result = await fetch(request);
      if (result.status === 200) {
        await cache.put(key, result.clone()).catch(() => {});
        return result;
      }
      return (await cache.match(key)) || result;
    } catch {
      return (await cache.match(key)) || Response.error();
    }
  })());
});
