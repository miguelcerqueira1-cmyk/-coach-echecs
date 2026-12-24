// Application installable : enregistrement du service worker (sw.js), bandeau
// « Nouvelle version disponible ». Guide d'installation et sauvegardes : installation.js.
// Importé pour ses effets par main.js ; aucune dépendance au reste de l'application.

const UPDATE_CHECK_MS = 30 * 60 * 1000;


function injectStyle() {
  const style = document.createElement('style');
  style.textContent = `
.pwa-update { position: fixed; left: 50%; bottom: max(12px, env(safe-area-inset-bottom)); transform: translateX(-50%);
  z-index: 1000; display: flex; align-items: center; gap: .7rem; width: max-content; max-width: calc(100vw - 32px);
  padding: .55rem .6rem .55rem .9rem; border: 1px solid var(--border); border-radius: 999px;
  background: var(--surface-2); color: var(--text); box-shadow: var(--shadow); font-size: .9rem; }
.pwa-update span { white-space: nowrap; }
.pwa-update button { border-radius: 999px; background: var(--accent); color: var(--accent-contrast); border: 0;
  padding: .35rem .8rem; font: inherit; font-weight: 600; cursor: pointer; }`;
  document.head.append(style);
}

function showUpdateBanner(reg) {
  if (document.querySelector('.pwa-update')) return;
  const bar = document.createElement('div');
  bar.className = 'pwa-update';
  bar.setAttribute('role', 'status');
  bar.innerHTML = '<span>Nouvelle version disponible</span><button type="button">Recharger</button>';
  bar.querySelector('button').onclick = () => {
    const waiting = reg.waiting;
    if (!waiting) { location.reload(); return; }
    let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!reloaded) { reloaded = true; location.reload(); }
    });
    waiting.postMessage({ type: 'SKIP_WAITING' });
  };
  document.body.append(bar);
}

// Appli installée : les moments en 3D (≈ 1,2 Mo, hors du précache) sont mis en cache une fois, au calme, pour marcher
// ensuite hors connexion (audit 24 déc.). Jamais en mode « économie de données » ni en navigateur simple.
function prechauffer3D() {
  try {
    const installee = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
    if (!installee || navigator.connection?.saveData || !navigator.serviceWorker.controller) return;
    const cle = 'coach-echecs:3d-cache-v1';
    if (localStorage.getItem(cle)) return;
    const go = () => Promise.all(['./vendor/three.module.js', './data/pieces-3d.json'].map((u) => fetch(u).then((r) => { if (!r.ok) throw new Error(r.status); })))
      .then(() => localStorage.setItem(cle, '1')).catch(() => {});
    (window.requestIdleCallback || ((f) => setTimeout(f, 8000)))(() => setTimeout(go, 5000));
  } catch { /* rien : la 3D se chargera à la première utilisation */ }
}

async function registerServiceWorker() {
  if (!('serviceWorker' in navigator) || !window.isSecureContext) return;
  let reg;
  try {
    reg = await navigator.serviceWorker.register('./sw.js', { scope: './' });
  } catch { return; /* navigation privée, stockage refusé… : l'application marche en ligne */ }
  prechauffer3D();
  // Une version attend déjà (installée lors d'une visite précédente).
  if (reg.waiting && navigator.serviceWorker.controller) showUpdateBanner(reg);
  reg.addEventListener('updatefound', () => {
    const sw = reg.installing;
    sw?.addEventListener('statechange', () => {
      // Sans contrôleur, c'est la première installation : rien à annoncer.
      if (sw.state === 'installed' && navigator.serviceWorker.controller) showUpdateBanner(reg);
    });
  });
  // Application installée : souvent laissée ouverte des jours. Vérification au retour au premier plan.
  let last = Date.now();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && Date.now() - last > UPDATE_CHECK_MS) {
      last = Date.now();
      reg.update().catch(() => {});
    }
  });
}

injectStyle();
if (document.readyState === 'complete') registerServiceWorker();
else window.addEventListener('load', registerServiceWorker, { once: true });
