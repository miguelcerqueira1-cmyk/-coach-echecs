// Rappel d'entraînement quotidien dans le navigateur (rappels-core.js pour la logique).
// - Appli ouverte : à l'heure choisie (vérifié à l'ouverture puis chaque minute), un bandeau en haut.
// - Appli fermée : notification envoyée par le service worker quand l'appareil le permet (Chrome sur
//   Android, appli installée : « Periodic Background Sync », passage à intervalle choisi par le système,
//   donc pas à la minute près). iPhone : notifications seulement dans l'appli installée.
// Le service worker lit sa copie des réglages dans le Cache Storage (il n'a pas accès au localStorage).
import { lire, ecrire, estDu, message, capacite, jourLocal } from './rappels-core.js';
import { loadProgress } from './progress.js';
import { langue } from './i18n.js';
const L = (fr, en) => (langue() === 'en' ? en : fr);

export const CACHE_RAPPELS = 'coach-echecs-rappels';
const CLE = () => `${location.origin}/__coach-echecs-rappels__`;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

let aRevoir = () => 0; // nombre de positions à revoir (fourni par l'appli : tableau de bord)
export function brancherCompteur(fn) { aRevoir = fn; }

export function environnement() {
  const ua = navigator.userAgent || '';
  const ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const installee = window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true;
  return { notification: 'Notification' in window, permission: 'Notification' in window ? Notification.permission : 'denied', ios, installee };
}

// Copie des réglages et du texte pour le service worker (et lecture de la date du dernier rappel envoyé par lui).
async function lireCopie() {
  try { const r = await (await caches.open(CACHE_RAPPELS)).match(CLE()); return r ? await r.json() : null; } catch { return null; }
}
export async function synchroniser() {
  const c = lire();
  const sw = await lireCopie();
  if (sw?.dernier && sw.dernier > c.dernier) { c.dernier = sw.dernier; ecrire(c); }
  try {
    const cache = await caches.open(CACHE_RAPPELS);
    await cache.put(CLE(), new Response(JSON.stringify({ ...c, jours: (loadProgress().jours || []).slice(-3), ...message({ aRevoir: aRevoir() }) }), { headers: { 'content-type': 'application/json' } }));
  } catch { /* Cache Storage indisponible : rappel à l'ouverture seulement */ }
}

// Notifications : permission, puis passage périodique du service worker si le navigateur le propose.
export async function activerNotifications() {
  const env = environnement();
  if (capacite(env) !== 'notif') return 'impossible';
  let perm = Notification.permission;
  if (perm === 'default') perm = await Notification.requestPermission();
  if (perm !== 'granted') return 'refusee';
  try {
    const reg = await navigator.serviceWorker?.ready;
    if (reg?.periodicSync) {
      const st = await navigator.permissions?.query({ name: 'periodic-background-sync' }).catch(() => null);
      if (!st || st.state === 'granted') await reg.periodicSync.register('rappel', { minInterval: 4 * 3600 * 1000 });
    }
  } catch { /* pas de passage périodique : rappel à l'ouverture */ }
  return 'ok';
}

// Appli ouverte : bandeau si le rappel est dû (une fois par jour au plus).
export async function verifier(now = new Date()) {
  await synchroniser();
  const c = lire();
  if (!estDu(c, now, loadProgress().jours || [])) return false;
  c.dernier = jourLocal(now);
  ecrire(c);
  await synchroniser();
  const m = message({ aRevoir: aRevoir() });
  document.querySelector('.rappel-bandeau')?.remove();
  const b = document.createElement('div');
  b.className = 'rappel-bandeau';
  b.setAttribute('role', 'status');
  b.innerHTML = `<span>🔔 ${esc(m.texte)}</span> <a class="btn-like primary" href="#/entrainement" data-rappel-go>${L('S’entraîner', 'Train')}</a> <button type="button" class="link-btn" data-rappel-fermer aria-label="${L('Fermer', 'Close')}">✕</button>`;
  document.body.prepend(b);
  const fermer = () => b.remove();
  b.querySelector('[data-rappel-go]').addEventListener('click', fermer);
  b.querySelector('[data-rappel-fermer]').addEventListener('click', fermer);
  return true;
}

let minuteur = null;
export function demarrer() {
  verifier();
  clearInterval(minuteur);
  minuteur = setInterval(() => verifier(), 60000);
}
