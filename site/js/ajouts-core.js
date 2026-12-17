// « Ajouter à ma routine » (maquette https://claude.ai/artifact/LmLuris2RZxxKF4GB3GDy1) : ce qui ne va pas (trou du
// répertoire, piège où je suis tombé, positions ratées d'une partie, ligne ratée au test, thème de problèmes raté)
// s'ajoute d'un appui au groupe « Ajouté par toi » sous le plan du jour (Accueil). 5 ajouts au plus en même temps ;
// un ajout lancé est coché ce jour-là, puis disparaît. Clé coach-echecs:ajouts-v1 (exportée avec « Mes données »).
// Fonctions pures (testées) ; lecture / écriture du stockage en bas.
import { jour } from './routine-core.js';

export const KEY = 'coach-echecs:ajouts-v1';
export const MAX_AJOUTS = 5;

// item : { cle, type: 'fiche' | 'reelle' | 'trou' | 'theme', titre: [fr, en], tag: [fr, en], ...cible }
// des : jour à partir duquel il apparaît (AAAA-MM-JJ) ; fait : jour où il a été lancé.
export const enAttente = (liste) => liste.filter((x) => !x.fait);
export const estAjoute = (liste, cle) => liste.some((x) => x.cle === cle);

export function ajouter(liste, item, { des = jour() } = {}) {
  if (estAjoute(liste, item.cle)) return { liste, ok: true, deja: true };
  if (enAttente(liste).length >= MAX_AJOUTS) return { liste, ok: false, plein: true };
  return { liste: [...liste, { ...item, des, fait: null }], ok: true };
}

// Ce que montre l'Accueil aujourd'hui : en attente (déjà visibles) + lancés aujourd'hui (cochés).
export function duJour(liste, date = jour()) {
  return liste.filter((x) => (x.fait ? x.fait === date : x.des <= date));
}

export function marquerFait(liste, cle, date = jour()) {
  return liste.map((x) => (x.cle === cle && !x.fait ? { ...x, fait: date } : x));
}

// Ménage : les ajouts lancés un autre jour disparaissent.
export const nettoyer = (liste, date = jour()) => liste.filter((x) => !x.fait || x.fait === date);

export function lire(storage = globalThis.localStorage) {
  try {
    const l = JSON.parse(storage?.getItem(KEY) || '[]');
    return Array.isArray(l) ? nettoyer(l.filter((x) => x && x.cle && x.type)) : [];
  } catch { return []; }
}

export function ecrire(liste, storage = globalThis.localStorage) {
  try { storage?.setItem(KEY, JSON.stringify(liste)); } catch { /* stockage plein */ }
}

// Ajout depuis un bouton : renvoie le message à afficher (FR, EN).
export function ajouterEtEnregistrer(item, { des, storage } = {}) {
  const r = ajouter(lire(storage), item, { des });
  if (r.ok && !r.deja) ecrire(r.liste, storage);
  return r;
}

// Jour suivant (AAAA-MM-JJ local) : « Revoir cette ligne demain ».
export function demain(now = new Date()) {
  const d = new Date(now);
  d.setDate(d.getDate() + 1);
  return jour(d);
}
