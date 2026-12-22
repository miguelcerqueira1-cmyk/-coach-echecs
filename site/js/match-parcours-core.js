// Matchs du parcours débutant propres à chaque étape (22 déc., maquette https://claude.ai/artifact/LprD2jShNbYwu4RQL5AFaM).
// Logique pure (node:test), tout vient de chess.js : rien n'est inventé.
//  - 'menace' (étape 2) : après chaque coup de Miguel, mes pièces qu'il vient de mettre en prise (attaquées et pas
//    défendues, ou attaquées par une pièce de moindre valeur) ; après ma réponse, la menace est parée ou non.
//  - 'plan' (étape 7) : Cavaliers sortis, Fous sortis, roque avant mon 10e coup.
//  - 'position' (étapes 3 et 8) : le match part d'une vraie position (base Lichess CC0) ; mon 1er coup est-il celui de
//    la solution ?
import { Chess } from '../vendor/chess.js';

const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };
const autre = (c) => (c === 'w' ? 'b' : 'w');
const cases = () => 'abcdefgh'.split('').flatMap((f) => [1, 2, 3, 4, 5, 6, 7, 8].map((r) => f + r));

// Mes pièces en prise (hors Roi et pions) dans la position fen, pour le camp donné.
export function enPrise(fen, camp) {
  const c = new Chess(fen);
  const adv = autre(camp);
  const res = [];
  for (const sq of cases()) {
    const p = c.get(sq);
    if (!p || p.color !== camp || p.type === 'k' || p.type === 'p') continue;
    const att = c.attackers(sq, adv);
    if (!att.length) continue;
    const def = c.attackers(sq, camp);
    const moindre = att.some((a) => VAL[c.get(a).type] < VAL[p.type]);
    if (!def.length || moindre) res.push({ sq, type: p.type });
  }
  return res;
}

// Nouvelles menaces créées par le coup de l'adversaire (fenAvant → fenApres) contre le camp donné.
export function nouvellesMenaces(fenAvant, fenApres, camp) {
  const avant = new Set(enPrise(fenAvant, camp).map((x) => x.sq));
  return enPrise(fenApres, camp).filter((x) => !avant.has(x.sq));
}

// Après mon coup (mv : { from, to }) : chaque menace ouverte devient « paree » (la pièce n'est plus en prise) ou
// « ratee ». Mon coup qui donne mat ou qui prend une pièce plus forte que la menacée compte comme paré.
export function resoudreMenaces(menaces, fenApres, mv, camp) {
  const c = new Chess(fenApres);
  const restent = new Set(enPrise(fenApres, camp).map((x) => x.sq));
  const contre = c.isCheckmate() || (mv.captured && menaces.every((m) => VAL[mv.captured] >= VAL[m.type]));
  return menaces.map((m) => {
    if (m.statut) return m;
    const ou = m.sq === mv.from ? mv.to : m.sq;
    const p = c.get(ou);
    const ok = contre || (p && p.color === camp && p.type === m.type && !restent.has(ou));
    return { ...m, statut: ok ? 'paree' : 'ratee' };
  });
}

// Le plan simple de l'étape 7, d'après les coups joués (SAN verbeux, départ = position initiale).
export function planFait(coups, camp) {
  const miens = coups.filter((m) => m.color === camp);
  const rang = camp === 'w' ? '1' : '8';
  const bouges = new Set(miens.map((m) => m.from));
  const cav = ['b' + rang, 'g' + rang].every((s) => bouges.has(s));
  const fous = ['c' + rang, 'f' + rang].every((s) => bouges.has(s));
  const i = miens.findIndex((m) => m.flags.includes('k') || m.flags.includes('q'));
  const roque = i >= 0 && i < 10;
  return { cav, fous, roque, n: [cav, fous, roque].filter(Boolean).length };
}

// Étoiles des nouveaux matchs. res : { issue, cp, donnees, menaces, plan, premierOk, mat, indicesPremier }.
export function etoilesNouveau(objectif, res) {
  if (objectif === 'menace') {
    if (res.issue === 'd') return { etoiles: 0, ok: false };
    const propre = !res.donnees;
    const toutes = (res.menaces || []).every((m) => m.statut === 'paree');
    const etoiles = 1 + (propre ? 1 : 0) + (propre && toutes ? 1 : 0);
    return { etoiles, ok: propre };
  }
  if (objectif === 'plan') {
    const n = res.plan?.n || 0;
    const etoiles = Math.max(res.issue === 'd' ? 0 : 1, res.donnees ? Math.min(n, 2) : n);
    return { etoiles, ok: n === 3 };
  }
  if (objectif === 'cachee') {
    const garde = res.issue === 'v' || (res.cp != null && res.cp >= 150);
    const etoiles = (res.premierOk ? 1 : 0) + (!res.donnees ? 1 : 0) + (garde ? 1 : 0);
    return { etoiles, ok: etoiles >= 2 && garde };
  }
  if (objectif === 'mat2') {
    const etoiles = (res.premierOk ? 1 : 0) + (res.mat ? 1 : 0) + (res.mat && res.premierOk && !res.indicesPremier ? 1 : 0);
    return { etoiles, ok: !!res.mat };
  }
  return null;
}
