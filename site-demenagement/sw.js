// Ancienne adresse (GitHub Pages) : BlitzRefute a déménagé sur https://blitzrefute.com.
// Ce service worker remplace celui de l'appli : il s'active tout de suite, efface les caches de
// l'ancienne appli, se désinscrit et recharge les pages ouvertes (qui affichent alors le déménagement).
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const k of await caches.keys()) await caches.delete(k);
    await self.registration.unregister();
    for (const c of await self.clients.matchAll({ type: 'window' })) { try { c.navigate(c.url); } catch { /* rien */ } }
  })());
});
