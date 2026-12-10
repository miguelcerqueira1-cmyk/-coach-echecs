// Milieu de partie : « jouer le plan » (logique pure). Point de départ : la position au bout de la ligne
// d'une fiche de mes ouvertures ; si c'est à l'adversaire de jouer, son coup est le 1er coup de la suite
// calculée par Stockfish (e.suite, scripts/prolonge-lignes.mjs). Les cases clés sont lues dans le texte
// « cases » de la fiche. Rien n'est inventé : textes de la fiche, coups du moteur.
import { Chess } from '../vendor/chess.js';

export const KEY = 'coach-echecs:milieu-v1';

// Fiches utilisables : un plan, une ligne rejouable.
export const fichesMilieu = (entries) => (entries || []).filter((e) => e.plan && Array.isArray(e.san) && e.san.length);

// Position de départ (chess.js) et coup adverse joué d'office (SAN, ou null).
export function departMilieu(e, camp) {
  const c = new Chess();
  for (const s of e.san) c.move(s);
  let adverse = null;
  if (c.turn() !== camp && e.suite?.san?.length) {
    try { adverse = c.move(e.suite.san[0]).san; } catch { adverse = null; }
  }
  return { chess: c, adverse, aMoi: c.turn() === camp && !c.isGameOver() };
}

// Cases nommées dans le texte « cases » de la fiche (« c5/e5 », « d4 et e4 »…), sans doublon.
export function casesCles(texte) {
  return [...new Set(String(texte || '').match(/\b[a-h][1-8]\b/g) || [])];
}

// Suite du moteur à partir de la position de départ (sans le coup adverse déjà joué), N demi-coups.
export function suiteMoteur(e, adverseJoue, n = 6) {
  const s = e.suite?.san || [];
  return s.slice(adverseJoue ? 1 : 0, (adverseJoue ? 1 : 0) + n);
}

export function chargerMilieu(storage = globalThis.localStorage) {
  try { const v = JSON.parse(storage.getItem(KEY) || '{}'); return v && typeof v === 'object' ? v : {}; } catch { return {}; }
}
export function noterMilieu(p, id, verdict, date = new Date().toISOString()) {
  const bon = ['meilleur', 'bon', 'theorie'].includes(verdict);
  const prev = p[id] || { essais: 0, bons: 0 };
  return { ...p, [id]: { essais: prev.essais + 1, bons: prev.bons + (bon ? 1 : 0), dernier: verdict, date } };
}
