// Logique pure du mode Entraînement (testée sans navigateur).
//
// Arbre construit à partir des fiches du répertoire :
//  - coups « du répertoire » pour notre camp : lignes principales et punitions ;
//  - coups adverses possibles (mode « fiches seulement ») : mêmes lignes ;
//  - pièges : notre coup fautif marqué dans chaque fiche (à ne pas jouer) ;
//  - erreurs adverses connues : coup fautif marqué dans les punitions (à punir).

import { couleurDe } from '../data/repertoires/meta.js';
import { langue } from './i18n.js';

export const key = (path) => path.join(',');

export function buildTree(entries, rep) {
  const tree = { ours: new Map(), theirs: new Map(), traps: new Map(), errors: new Map(), color: null };
  const add = (map, k, uci, info) => {
    if (!map.has(k)) map.set(k, new Map());
    const m = map.get(k);
    if (!m.has(uci)) m.set(uci, []);
    m.get(uci).push(info);
  };
  for (const e of entries) {
    if (e.rep !== rep) continue;
    const color = couleurDe(rep);
    tree.color = color;
    const lines = [{ uci: e.uci, kind: 'ligne' }];
    if (e.punition) lines.push({ uci: e.punition.uci, kind: 'punition', marked: e.punition.marked });
    for (const l of lines) {
      for (let i = 0; i < l.uci.length; i++) {
        const mover = i % 2 === 0 ? 'w' : 'b';
        const k = key(l.uci.slice(0, i));
        const info = { id: e.id, nom: e.nom, kind: l.kind };
        if (mover === color) add(tree.ours, k, l.uci[i], info);
        else add(tree.theirs, k, l.uci[i], info);
        if (l.kind === 'punition' && i === l.marked) {
          tree.errors.set(key(l.uci.slice(0, i + 1)), { id: e.id, nom: e.nom, texte: e.punition.texte, suite: l.uci.slice(i + 1) });
        }
      }
    }
    if (e.piege) {
      const m = e.piege.marked;
      tree.traps.set(key(e.piege.uci.slice(0, m)), { uci: e.piege.uci[m], id: e.id, nom: e.nom, texte: e.piege.texte });
    }
  }
  return tree;
}

// Tirage pondéré par le nombre de parties ; `rng` injectable pour les tests.
export function weightedPick(moves, rng = Math.random) {
  const total = moves.reduce((a, m) => a + m.weight, 0);
  if (!total) return null;
  let r = rng() * total;
  for (const m of moves) {
    r -= m.weight;
    if (r < 0) return m;
  }
  return moves.at(-1);
}

// Verdict sur notre coup. `loss` : perte d'évaluation en centipions (≥ 0) par rapport au
// meilleur coup du moteur, ou null si le coup est du répertoire (pas d'analyse nécessaire).
export function verdict({ inBook, isBookMove, isTrap, loss }) {
  if (isTrap) return { level: 'piege', ok: false };
  if (isBookMove) return { level: 'repertoire', ok: true };
  if (loss == null) return { level: 'inconnu', ok: true };
  if (loss <= 40) return { level: inBook ? 'bon-hors-fiche' : 'bon', ok: true };
  if (loss <= 120) return { level: 'imprecision', ok: false };
  if (loss <= 300) return { level: 'erreur', ok: false };
  return { level: 'gaffe', ok: false };
}

export const VERDICT_TEXT = langue() === 'en' ? {
  repertoire: '✔ Repertoire move',
  bon: '✔ Good move (the engine agrees)',
  'bon-hors-fiche': '✔ Good move, but not the one in your repertoire',
  inconnu: '✔ Move played',
  imprecision: '≈ Inaccuracy',
  erreur: '✘ Mistake',
  gaffe: '✘ Blunder',
  piege: '✘ That’s the line’s trap!',
} : {
  repertoire: '✔ Coup du répertoire',
  bon: '✔ Bon coup (le moteur est d’accord)',
  'bon-hors-fiche': '✔ Bon coup, mais ce n’est pas celui de ton répertoire',
  inconnu: '✔ Coup joué',
  imprecision: '≈ Imprécision',
  erreur: '✘ Erreur',
  gaffe: '✘ Gaffe',
  piege: '✘ C’est le piège de la fiche !',
};

// Évaluation (score UCI du camp au trait) → centipions du point de vue de `color`.
export function cpFrom(score, turn, color) {
  if (!score) return null;
  const v = score.type === 'mate' ? Math.sign(score.value || -1) * (10000 - Math.abs(score.value)) : score.value;
  return turn === color ? v : -v;
}

// ---------- Révision espacée ----------
// Une « carte » = une position du répertoire où c'est à nous de jouer (clé = chemin UCI).
// Planification inspirée de SM-2, simplifiée : bonne réponse → intervalle × facilité ;
// erreur → la carte revient le jour même et sa facilité baisse.

const DAY = 86400000;
export const RELEARN_MS = 10 * 60000; // une position ratée revient 10 minutes plus tard

export function cardsFor(tree) {
  return [...tree.ours.keys()].map((k) => ({ k, path: k ? k.split(',') : [] }));
}

export function schedule(prev, ok, now = Date.now()) {
  const c = { interval: 0, ease: 2.5, reps: 0, lapses: 0, due: now, seen: 0, ...prev };
  c.seen = now;
  if (ok) {
    c.reps++;
    c.interval = c.reps === 1 ? 1 : c.reps === 2 ? 3 : Math.round(c.interval * c.ease);
    c.due = now + c.interval * DAY;
  } else {
    c.reps = 0;
    c.lapses++;
    c.ease = Math.max(1.3, c.ease - 0.2);
    c.interval = 0;
    c.due = now + RELEARN_MS;
  }
  return c;
}

// Cartes à réviser : d'abord les échues (les plus en retard et les plus ratées d'abord),
// puis au plus `newMax` positions jamais vues, dans l'ordre des lignes (de la plus courte).
export function pickCards(cards, states, { now = Date.now(), max = 10, newMax = 5 } = {}) {
  const due = cards.filter((c) => states[c.k] && states[c.k].due <= now)
    .sort((a, b) => (states[b.k].lapses - states[a.k].lapses) || (states[a.k].due - states[b.k].due));
  const fresh = cards.filter((c) => !states[c.k]).sort((a, b) => a.path.length - b.path.length);
  return [...due, ...fresh.slice(0, newMax)].slice(0, max);
}

export function revisionStats(cards, states, now = Date.now()) {
  let due = 0; let learned = 0; let fresh = 0;
  for (const c of cards) {
    const s = states[c.k];
    if (!s) fresh++;
    else {
      if (s.due <= now) due++;
      if (s.reps >= 2) learned++;
    }
  }
  return { total: cards.length, due, learned, fresh };
}

// Plafond des révisions (avis des joueurs, 2026-12 : les files de révision qui s'empilent découragent) :
// au plus PLAFOND_REVISION positions révisées par jour ; le reste attend demain, sans compteur qui gonfle.
export const PLAFOND_REVISION = 10;
const jourJ = (now) => `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
export function revisionsReste(jour, now = new Date()) {
  return Math.max(0, PLAFOND_REVISION - (jour?.d === jourJ(now) ? jour.n || 0 : 0));
}
export function noterRevisionJour(jour, now = new Date()) {
  const d = jourJ(now);
  return { d, n: (jour?.d === d ? jour.n || 0 : 0) + 1 };
}

// Position ratée à corriger (revient 10 min après l'erreur) : ne compte pas dans le plafond du jour et reste
// proposée même une fois les 10 révisions faites (mieux vaut corriger une erreur tant qu'elle est fraîche).
export const estCorrection = (st) => !!st && st.reps === 0 && st.lapses > 0;
export function correctionsDues(states, now = Date.now()) {
  return Object.values(states || {}).filter((st) => estCorrection(st) && st.due <= now).length;
}
