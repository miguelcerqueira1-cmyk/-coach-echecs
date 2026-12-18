// Formule gratuite : limites PAR JOUR (décision du 2026-12-04). Le joueur gratuit peut faire des choses tous les
// jours, puis ça bloque jusqu'au lendemain. Illimité en gratuit : les 3 variantes par ouverture (leçons, rejouer de
// mémoire), la partie contre l'ordinateur (niveaux 1 à 4), le parcours débutant, le moteur, Mes parties.
// Le Rush garde son propre compteur (rush-core.js, RUSH_GRATUITS = 3 par jour).
// Clé `coach-echecs:quota-v1` : { jour: 'AAAA-MM-JJ', problemes, finales, reflexes, puzzleRush } (propre à l'appareil).

export const QUOTA_KEY = 'coach-echecs:quota-v1';
export const LIMITES = { problemes: 15, finales: 3, reflexes: 3, puzzleRush: 3, erreurs: 5, drapeau: 3 };

// Jour local (AAAA-MM-JJ), comme la routine du jour.
export function jourLocal(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function lireQuota(storage = globalThis.localStorage, now = new Date()) {
  const j = jourLocal(now);
  let d = null;
  try { d = JSON.parse(storage?.getItem(QUOTA_KEY) || 'null'); } catch { d = null; }
  const vide = !d || d.jour !== j;
  const out = { jour: j };
  for (const k of Object.keys(LIMITES)) out[k] = vide ? 0 : d[k] | 0;
  return out;
}

// Ce qu'il reste aujourd'hui pour un type (Infinity en Pro).
export function restant(type, { pro = false, storage = globalThis.localStorage, now = new Date() } = {}) {
  if (pro) return Infinity;
  return Math.max(0, LIMITES[type] - lireQuota(storage, now)[type]);
}

// Compte n utilisations (rien en Pro). Renvoie ce qu'il reste ensuite.
export function compter(type, { pro = false, n = 1, storage = globalThis.localStorage, now = new Date() } = {}) {
  if (pro) return Infinity;
  const d = lireQuota(storage, now);
  d[type] = Math.min(LIMITES[type], d[type] + n);
  try { storage?.setItem(QUOTA_KEY, JSON.stringify(d)); } catch { /* stockage plein ou bloqué : on laisse jouer */ }
  return LIMITES[type] - d[type];
}
