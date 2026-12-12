// Licence BlitzRefute Pro sur cet appareil (verrou côté serveur : worker/src/licences.js).
// - coach-echecs:licence  { cle, jeton, expire } : SECRET, jamais exporté par « Mes données » (transfer.js).
// - coach-echecs:appareil identifiant aléatoire de l'appareil (3 appareils par clé), propre à l'appareil.
// Le jeton (30 jours) sert à recevoir les fiches Pro (GET /v1/pro-content) ; il est renouvelé tout seul
// avec la clé quand il approche de sa fin.
export const CLE_LICENCE = 'coach-echecs:licence';
export const CLE_APPAREIL = 'coach-echecs:appareil';
const RENOUVELER_AVANT = 7 * 86400000;

let apiUrl = '';
let apiConnue;
const apiPrete = new Promise((r) => { apiConnue = r; });
export function setLicenceApi(url) { apiUrl = String(url || '').replace(/\/+$/, ''); apiConnue(); }
// Adresse du serveur (config.json, lu par main.js) ; attend sa lecture si une page la demande avant.
export async function licenceApi() {
  if (!apiUrl) await Promise.race([apiPrete, new Promise((r) => setTimeout(r, 8000))]);
  return apiUrl;
}

export function lireLicence() {
  try { const l = JSON.parse(localStorage.getItem(CLE_LICENCE) || 'null'); return l?.cle ? l : null; } catch { return null; }
}

function ecrire(l) {
  try { if (l) localStorage.setItem(CLE_LICENCE, JSON.stringify(l)); else localStorage.removeItem(CLE_LICENCE); } catch { /* stockage plein */ }
  window.dispatchEvent(new CustomEvent('pro-change'));
}

export function appareil() {
  try {
    let a = localStorage.getItem(CLE_APPAREIL);
    if (!/^[A-Za-z0-9_-]{8,64}$/.test(a || '')) {
      a = [...crypto.getRandomValues(new Uint8Array(12))].map((b) => b.toString(16).padStart(2, '0')).join('');
      localStorage.setItem(CLE_APPAREIL, a);
    }
    return a;
  } catch { return 'appareil-inconnu'; }
}

// Cle de licence (« BR-… ») ou autre chose (code administratrice) ?
export const ressembleCle = (t) => /^\s*BR[\s-]*([A-Z0-9][\s-]*){16}$/i.test(String(t || ''));

async function appeler(chemin, corps) {
  await licenceApi();
  if (!apiUrl) return { erreur: 'Serveur de l’appli injoignable pour l’instant. Réessaie plus tard.' };
  let r;
  try {
    r = await fetch(`${apiUrl}${chemin}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...corps, appareil: appareil() }) });
  } catch { return { erreur: 'Pas de connexion. Réessaie quand tu es en ligne.' }; }
  let d = {};
  try { d = await r.json(); } catch { /* rien */ }
  return r.ok ? { d } : { erreur: d.error || `Erreur ${r.status}`, statut: r.status, d };
}

function garder(d) {
  ecrire({ cle: d.cle, jeton: d.jeton, expire: d.expire });
  return { ok: true, cle: d.cle };
}

export async function activerCle(cle) {
  const r = await appeler('/v1/licence/activer', { cle });
  return r.erreur ? { ok: false, message: r.erreur } : garder(r.d);
}

export async function activerAchat(session) {
  const r = await appeler('/v1/licence/achat', { session });
  if (r.erreur) return { ok: false, message: r.erreur, cle: r.d?.cle };
  return garder(r.d);
}

export async function activerAdmin(code) {
  const r = await appeler('/v1/licence/admin', { code });
  return r.erreur ? { ok: false, message: r.erreur } : garder(r.d);
}

// Outils de l'administratrice (code Pro) : chercher les achats d'un e-mail, code d'activation pour
// un nouvel appareil, accès cadeau, libérer les appareils, désactiver / réactiver.
export async function actionAdmin(code, action, extra = {}) {
  const r = await appeler('/v1/licence/admin', { code, action, ...extra });
  return r.erreur ? { ok: false, message: r.erreur } : { ok: true, ...r.d };
}

export function oublierLicence() { ecrire(null); }

// Jeton valide pour recevoir le contenu Pro (renouvelé avec la clé s'il expire bientôt). null sinon.
export async function jetonValide() {
  const l = lireLicence();
  if (!l) return null;
  const reste = Date.parse(l.expire || 0) - Date.now();
  if (l.jeton && reste > RENOUVELER_AVANT) return l.jeton;
  const r = await appeler('/v1/licence/activer', { cle: l.cle });
  if (r.d?.jeton) { try { localStorage.setItem(CLE_LICENCE, JSON.stringify({ cle: r.d.cle, jeton: r.d.jeton, expire: r.d.expire })); } catch { /* rien */ } return r.d.jeton; }
  if (r.statut === 403 || r.statut === 404) { ecrire(null); return null; } // clé désactivée ou inconnue
  return reste > 0 ? l.jeton : null; // hors connexion : l'ancien jeton tant qu'il vaut
}
