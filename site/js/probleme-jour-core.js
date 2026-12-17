// Problème du jour (2026-12-17) : le même problème pour tout le monde ce jour-là, de tout niveau et de tout thème
// (data/problemes-jour.json, scripts/problemes-jour.mjs, base Lichess CC0). Miguel annonce le thème ; après, on peut
// l'analyser avec Stockfish. État du jour sur l'appareil : clé `coach-echecs:probleme-jour-v1` { jour, id, reussi }.
// Gratuit pour tous (ne compte pas dans la limite de problèmes du jour).
export const KEY = 'coach-echecs:probleme-jour-v1';
const ORIGINE = Date.UTC(2026, 0, 1);

export const jourLocal = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// Numéro du jour (jour local) : le problème change à minuit chez le joueur.
export function indexDuJour(d = new Date(), n = 366) {
  const jours = Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - ORIGINE) / 86400000);
  return ((jours % n) + n) % n;
}

export const entreeDuJour = (liste, d = new Date()) => (Array.isArray(liste) && liste.length ? liste[indexDuJour(d, liste.length)] : null);

// État du jour (null si rien aujourd'hui).
export function lireEtat(storage = globalThis.localStorage, d = new Date()) {
  try {
    const e = JSON.parse(storage?.getItem(KEY) || 'null');
    return e && e.jour === jourLocal(d) ? e : null;
  } catch { return null; }
}

export function noterEtat(id, reussi, storage = globalThis.localStorage, d = new Date()) {
  const avant = lireEtat(storage, d);
  // Le premier essai du jour compte : réussi plus tard après un échec reste « trouvé avec de l'aide ».
  const e = { jour: jourLocal(d), id, reussi: avant && avant.id === id ? avant.reussi : reussi, fait: true };
  try { storage?.setItem(KEY, JSON.stringify(e)); } catch { /* stockage bloqué */ }
  return e;
}

// Phrase de Miguel : « Mat en 3. » pour les mats, sinon « Thème : Fourchette. »
export function annonce(themeId, nom, en = false) {
  if (/^mateIn\d$/.test(themeId)) return `${nom}.`;
  return en ? `Theme: ${nom}.` : `Thème : ${nom}.`;
}
