// Niveaux réglables des exercices (logique pure, testée par node:test) : problèmes du parcours débutant
// (5 tranches de la banque de problèmes Lichess) et finales de mat (Facile / Moyen / Difficile).
// Données : coach-echecs:niveaux-v1 { problemes: 'easiest'…'hardest', finales: 'facile' | 'moyen' | 'difficile' }.
// Une finale « Facile » ou « Moyen » est une autre position de départ (f.niveaux[niveau] : fen, limite,
// astuce), vérifiée par Stockfish comme la position « Difficile » (scripts/verify-finales.mjs).

import { langue } from './i18n.js';
const L = (fr, en) => (langue() === 'en' ? en : fr);

export const KEY = 'coach-echecs:niveaux-v1';

// Mêmes noms que les tranches de difficulté de la banque (puzzles-core TRANCHES).
export const NIVEAUX_PROBLEMES = [
  { id: 'easiest', nom: L('Très facile', 'Very easy') },
  { id: 'easier', nom: L('Facile', 'Easy') },
  { id: 'normal', nom: L('Moyen', 'Medium') },
  { id: 'harder', nom: L('Difficile', 'Hard') },
  { id: 'hardest', nom: L('Très difficile', 'Very hard') },
];
export const NIVEAUX_FINALE = [
  { id: 'facile', nom: L('Facile', 'Easy') },
  { id: 'moyen', nom: L('Moyen', 'Medium') },
  { id: 'difficile', nom: L('Difficile', 'Hard') },
];
const DEFAUT = { problemes: 'easiest', finales: 'facile' };
const LISTES = { problemes: NIVEAUX_PROBLEMES, finales: NIVEAUX_FINALE };

export function lireNiveaux(storage = globalThis.localStorage) {
  let v = {};
  try { v = JSON.parse(storage.getItem(KEY) || '{}') || {}; } catch { /* illisible */ }
  const out = {};
  for (const k of Object.keys(DEFAUT)) out[k] = LISTES[k].some((n) => n.id === v[k]) ? v[k] : DEFAUT[k];
  return out;
}

export function ecrireNiveau(cle, valeur, storage = globalThis.localStorage) {
  if (!LISTES[cle]?.some((n) => n.id === valeur)) return lireNiveaux(storage);
  const d = { ...lireNiveaux(storage), [cle]: valeur };
  try { storage.setItem(KEY, JSON.stringify(d)); } catch { /* stockage plein */ }
  return d;
}

export const nomNiveau = (id) => [...NIVEAUX_PROBLEMES, ...NIVEAUX_FINALE].find((n) => n.id === id)?.nom || id;

// Niveaux proposés pour une finale : les 3 si elle a des positions plus simples, sinon « difficile » seul.
export const niveauxDe = (f) => (f?.niveaux ? NIVEAUX_FINALE.map((n) => n.id) : ['difficile']);

// La finale au niveau demandé (même id) : position, limite et astuce du niveau ; niveau inconnu → difficile.
export function versionFinale(f, niveau) {
  const n = niveau !== 'difficile' ? f?.niveaux?.[niveau] : null;
  if (!n) return { ...f, niveau: 'difficile' };
  const t = langue() === 'en' && n.en ? { ...n, ...n.en } : n;
  return { ...f, fen: t.fen, limite: t.limite, astuce: t.astuce || null, niveau };
}
