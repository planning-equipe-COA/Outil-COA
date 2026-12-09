// Boîte à outils COA — ouverture instantanée depuis la copie du téléphone, mise à jour en arrière-plan (4 déc. 2026 : l'ouverture
// était longue, le réseau d'abord attendait index.html, airports.json et airlines.json à chaque lancement). Si index.html a changé,
// la page reçoit {type:'maj'} et propose « Nouvelle version · Afficher ». Sans copie (1re ouverture) : réseau, puis copie.
// Changer CACHE purge l'ancienne copie.
const CACHE = 'coa-outils-v173';
const FILES = ['./', 'index.html', 'airports.json', 'airlines.json', 'aircraft.json', 'manifest.json', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('coa-outils') && x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
const isPage = r => r.mode === 'navigate' || /\/(index\.html)?$/.test(new URL(r.url).pathname);
async function tell() { await (await caches.open(CACHE)).put('__maj__', new Response(String(Date.now()))); (await self.clients.matchAll({ type: 'window' })).forEach(c => c.postMessage({ type: 'maj' })); }
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== self.location.origin) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const key = isPage(r) ? './' : r, hit = await c.match(key, { ignoreSearch: true }), old = hit && isPage(r) ? hit.clone() : null; // copie avant de rendre hit à la page
    // une requête de navigation ne peut pas être refaite avec des options : on redemande l'adresse
    const net = fetch(isPage(r) ? new Request(r.url, { cache: 'no-cache', credentials: 'same-origin' }) : new Request(r, { cache: 'no-cache' })).then(async res => {
      if (res.ok) { if (old) { const [a, b] = await Promise.all([old.text(), res.clone().text()]); if (a !== b) { await c.put('./', res.clone()); await c.put('index.html', res.clone()); tell(); return res; } }
        await c.put(key, res.clone()); }
      return res; });
    if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
    return net.catch(() => caches.match(r, { ignoreSearch: true }));
  }));
});
// notifications envoyées par le relais (annulations, déroutements, retards, panne de la source des vols)
self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) { d = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Boîte à outils COA', { body: d.body || '', tag: d.tag, icon: 'icon-192.png', badge: 'icon-192.png', data: { url: d.url || './#vols' } }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || './', self.registration.scope).href;
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) if ('focus' in c) { if (c.navigate) c.navigate(url).catch(() => {}); return c.focus(); }
    return clients.openWindow(url);
  }));
});
