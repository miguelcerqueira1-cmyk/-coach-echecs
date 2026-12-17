// « Teste ton ouverture » : choix du coup de l'adversaire (fonctions pures, testées sans navigateur).
// L'adversaire reste dans tes leçons (sinon on ne pourrait rien t'expliquer) :
//  - avec l'Opening Explorer Lichess : parmi les coups de tes leçons, pondérés par les parties de ton niveau ;
//  - sinon : les coups de tes leçons, les plus joués au top d'abord (fréquences Élite des fiches).
import { key } from './training-core.js';

// Coups adverses prévus par les fiches dans cette position : { uci, weight, ids }.
// weight = 1 + somme des fréquences Élite des fiches qui passent par ce coup (fréquence observée, pas une évaluation).
export function coupsFiches(tree, path, freqDe = () => 0) {
  const opts = tree.theirs.get(key(path));
  if (!opts) return [];
  return [...opts.entries()].map(([uci, infos]) => {
    const ids = [...new Set(infos.map((i) => i.id))];
    return { uci, weight: 1 + ids.reduce((a, id) => a + (Number(freqDe(id)) || 0), 0), ids };
  });
}

// Coups de l'Opening Explorer gardés s'ils sont dans tes leçons. total = toutes les parties de la position
// (pour dire « comme 21 % des joueurs »). Renvoie { moves: [{ uci, weight }], total }.
export function coupsLichess(explorerMoves, permis) {
  const ok = new Set(permis.map((m) => m.uci));
  const all = (explorerMoves || []).map((m) => ({ uci: m.uci, weight: (m.white || 0) + (m.draws || 0) + (m.black || 0) }));
  const total = all.reduce((a, m) => a + m.weight, 0);
  return { moves: all.filter((m) => ok.has(m.uci) && m.weight > 0), total };
}

// « Teste-la » après une leçon : le coup de la leçon pèse au moins autant que tous les autres réunis.
export function favoriser(moves, uci) {
  if (!uci || !moves.some((m) => m.uci === uci)) return moves;
  const autres = moves.filter((m) => m.uci !== uci).reduce((a, m) => a + m.weight, 0);
  return moves.map((m) => (m.uci === uci ? { ...m, weight: Math.max(m.weight, autres) } : m));
}

// Pourcentage arrondi (« 21 % ») ; moins de 1 % → « moins de 1 % ».
export function pourcent(weight, total) {
  if (!total) return null;
  const p = (100 * weight) / total;
  return p < 1 ? '< 1' : String(Math.round(p));
}

// Fin du test : étoiles comme une leçon (3 = tout du premier coup).
export function etoilesTeste(bons, total) {
  if (!total) return 0;
  const r = bons / total;
  return r === 1 ? 3 : r >= 0.7 ? 2 : 1;
}
