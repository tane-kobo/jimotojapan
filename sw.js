/* Jimoto Japan：旅のメモを通信なしで開く service worker（scripts/trip_mytrip.py が作る。手で直さない）。
   旅のメモのページで利用者が押したときだけ登録される。同じサイトの GET だけ。控え（jj-off-*）にあるものだけを通信なしのときに返す。 */
const V = "jj-off-5a994a7d";
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => { e.waitUntil(self.clients.claim()); });
self.addEventListener("fetch", e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== self.location.origin) return;
  if (r.mode !== "navigate" && !/\.(css|js|json)$/.test(u.pathname)) return;
  e.respondWith(fetch(r).then(res => {
    if (res && res.ok) caches.match(r, { ignoreSearch: true }).then(m => { if (m) { const cp = res.clone(); caches.keys().then(ks => ks.filter(k => k.startsWith("jj-off")).forEach(k => caches.open(k).then(c => c.match(r, { ignoreSearch: true }).then(x => x && c.put(r, cp.clone()))))); } });
    return res;
  }).catch(() => caches.match(r, { ignoreSearch: true }).then(m => m || Response.error())));
});
