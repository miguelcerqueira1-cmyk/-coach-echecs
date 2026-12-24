// Ouvertures choisies par l'utilisateur (« Mon répertoire ») : un ou plusieurs répertoires par
// groupe (Blancs, contre 1.e4, contre 1.d4). Toutes les pages ne montrent que ces répertoires.
// Enregistré dans `coach-echecs:mon-repertoire` (exporté par « Mes données »).
// - premier visiteur : aucun choix → page d'accueil, puis écran de choix ;
// - utilisateur d'avant le passage grand public (données déjà présentes) : Gambit Dame +
//   Caro-Kann, enregistré automatiquement pour que rien ne change.
import { REPERTOIRES, GROUPES, CHOIX_HISTORIQUE } from '../data/repertoires/meta.js';
import { localiserData } from './donnees-langue.js';
import { langue as langueErr } from './i18n.js';
const Lerr = (fr, en) => (langueErr() === 'en' ? en : fr); // messages d'erreur dans la langue choisie (audit 24 déc.)

export const KEY = 'coach-echecs:mon-repertoire';

function lire(storage) {
  try {
    const v = JSON.parse(storage.getItem(KEY) || 'null');
    return Array.isArray(v?.ids) ? v : null;
  } catch { return null; }
}

// Données d'un utilisateur existant (autres que l'apparence) : il garde Gambit Dame + Caro-Kann.
// Ne comptent pas : la langue, les caches, l'état propre à l'appareil, et la partie vide que
// l'échiquier enregistre dès la première visite (sinon un simple rechargement — par exemple le
// changement de langue — ferait passer un nouveau visiteur pour un ancien utilisateur).
const NEUTRES = ['coach-echecs:langue', 'coach-echecs:lichess-cache-v1', 'coach-echecs:installation-v1', 'coach-echecs:youtube-v1'];
function partieVide(storage, k) {
  if (k !== 'coach-echecs:partie:v1') return false;
  try { return !(JSON.parse(storage.getItem(k))?.moves?.length); } catch { return false; }
}
export function utilisateurExistant(storage = localStorage) {
  for (let i = 0; i < storage.length; i++) {
    const k = storage.key(i);
    if (k?.startsWith('coach-echecs:') && k !== KEY && !NEUTRES.includes(k) && !partieVide(storage, k)) return true;
  }
  return false;
}

// À appeler au démarrage, avant toute écriture : décide s'il faut montrer l'accueil.
export function initChoix(storage = localStorage) {
  if (lire(storage)) return { premiereVisite: false };
  if (utilisateurExistant(storage)) {
    enregistrer(CHOIX_HISTORIQUE, storage, { auto: true });
    return { premiereVisite: false };
  }
  return { premiereVisite: true };
}

export function aChoisi(storage = localStorage) { return !!lire(storage); }
// Ouvertures mises d'office (débutant du parcours, ou ancien utilisateur) : pas encore choisies par le joueur.
export function choixAuto(storage = localStorage) { return !!lire(storage)?.auto; }

// Répertoires choisis, dans l'ordre de REPERTOIRES (défaut : Gambit Dame + Caro-Kann).
export function choisis(storage = localStorage) {
  const ids = (lire(storage)?.ids || CHOIX_HISTORIQUE).filter((id) => REPERTOIRES[id]);
  return Object.keys(REPERTOIRES).filter((id) => ids.includes(id));
}

export function enregistrer(ids, storage = localStorage, { auto = false } = {}) {
  const ok = Object.keys(REPERTOIRES).filter((id) => ids.includes(id));
  if (!ok.length) throw new Error(Lerr('Choisis au moins une ouverture.', 'Pick at least one opening.'));
  try { storage.setItem(KEY, JSON.stringify({ ids: ok, auto, at: new Date().toISOString() })); } catch { /* stockage plein */ }
  return ok;
}

// Ouvertures surprises (rangée à part d'Apprendre) : toujours ouvertes, jamais dans `choisis`
// (ni écran de choix, ni routine, ni révisions : ces parties de l'appli partent de `choisis`).
export const SURPRISES = Object.values(REPERTOIRES).filter((r) => r.groupe === 'surprise').map((r) => r.id);
export const estSurprise = (rep) => REPERTOIRES[rep]?.groupe === 'surprise';

// Données du répertoire restreintes aux ouvertures choisies + ouvertures surprises (toutes les
// fiches restent dans `tous`).
export function filtrerData(brut, ids = choisis()) {
  const data = localiserData(brut);
  const keep = ids.filter((id) => data.repertoires?.[id] && !estSurprise(id));
  const surprises = SURPRISES.filter((id) => data.repertoires?.[id] && !keep.includes(id));
  const set = new Set([...keep, ...surprises]);
  return {
    ...data, tous: data.entries, tousRepertoires: data.repertoires, choisis: keep, surprises,
    entries: data.entries.filter((e) => set.has(e.rep)),
    repertoires: Object.fromEntries([...keep, ...surprises].map((id) => [id, data.repertoires[id]])),
  };
}

// Libellé court d'un choix (réglages) : « Gambit Dame · Caro-Kann ».
export function resume(ids = choisis()) {
  return ids.map((id) => REPERTOIRES[id]?.titre).filter(Boolean).join(' · ');
}

// Répertoires d'un groupe, dans l'ordre (écran de choix).
export const parGroupe = (groupe) => Object.values(REPERTOIRES).filter((r) => r.groupe === groupe);

export { REPERTOIRES, GROUPES };
