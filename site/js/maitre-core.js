// « Pense comme un maître » : logique sans affichage.
// Chaque position vient d'une partie de championnat du monde (même source que les Parties légendaires). On propose
// 3 plans ; chaque plan est un THÈME reconnu par chess.js sur des coups réels de la position :
//   - le bon plan est celui du coup joué par le maître (Stockfish profondeur 18 : à moins de 0,4 pion du meilleur) ;
//   - pour chaque mauvais plan, TOUS les coups de ce thème sont nettement moins bons (au moins 1 pion de moins).
// Données : site/data/maitre.json, GÉNÉRÉ par scripts/maitre.mjs. Progression : coach-echecs:maitre-v1.
import { Chess } from '../vendor/chess.js';

const CLE = 'coach-echecs:maitre-v1';
const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const col = (sq) => sq.charCodeAt(0) - 97;
const rang = (sq) => Number(sq[1]) - 1;
const nomCase = (c, r) => String.fromCharCode(97 + c) + (r + 1);

function pieces(c) {
  const out = [];
  c.board().forEach((ligne) => ligne.forEach((x) => { if (x) out.push(x); }));
  return out;
}
const roiDe = (c, coul) => pieces(c).find((x) => x.type === 'k' && x.color === coul)?.square;

// Pion passé : aucun pion adverse devant lui sur sa colonne ni sur les colonnes voisines.
export function estPasse(c, sq, coul) {
  const f = col(sq), r = rang(sq);
  return !pieces(c).some((x) => x.type === 'p' && x.color !== coul && Math.abs(col(x.square) - f) <= 1
    && (coul === 'w' ? rang(x.square) > r : rang(x.square) < r));
}
const colonneOuverte = (c, f) => !pieces(c).some((x) => x.type === 'p' && col(x.square) === f);
// Case forte : dans le camp adverse (rangs 4 à 6 vus du joueur), protégée par un pion à soi, aucun pion adverse ne peut la chasser.
function caseForte(c, sq, coul) {
  const f = col(sq), r = rang(sq);
  const rr = coul === 'w' ? r : 7 - r;
  if (rr < 3 || rr > 5) return false;
  const P = pieces(c).filter((x) => x.type === 'p');
  const protege = P.some((x) => x.color === coul && Math.abs(col(x.square) - f) === 1 && rang(x.square) === r + (coul === 'w' ? -1 : 1));
  const chasse = P.some((x) => x.color !== coul && Math.abs(col(x.square) - f) === 1 && (coul === 'w' ? rang(x.square) > r : rang(x.square) < r));
  return protege && !chasse;
}
const materielPieces = (c, coul) => pieces(c).filter((x) => x.color === coul && !['p', 'k'].includes(x.type)).length;
const distCentre = (sq) => Math.max(Math.abs(col(sq) - 3.5), Math.abs(rang(sq) - 3.5));
const DEPART = { w: { n: ['b1', 'g1'], b: ['c1', 'f1'] }, b: { n: ['b8', 'g8'], b: ['c8', 'f8'] } };

// Thème d'un coup (objet chess.js, avec .before / .after), ou null. L'ordre donne le thème le plus précis.
export function themeDuCoup(mv, ply) {
  const avant = new Chess(mv.before), apres = new Chess(mv.after);
  const moi = mv.color, lui = moi === 'w' ? 'b' : 'w';
  const finale = !pieces(avant).some((x) => x.type === 'q') && materielPieces(avant, 'w') <= 2 && materielPieces(avant, 'b') <= 2;
  if (mv.piece === 'k') return finale && distCentre(mv.to) < distCentre(mv.from) ? 'roi' : null;
  if (mv.piece === 'p' && !mv.captured && estPasse(apres, mv.to, moi)) return 'passe';
  if (mv.piece === 'n' && !mv.captured && caseForte(apres, mv.to, moi)) return 'case';
  if (mv.piece === 'r' && !mv.captured && col(mv.from) !== col(mv.to) && colonneOuverte(apres, col(mv.to))) return 'colonne';
  if (['n', 'b'].includes(mv.piece) && !mv.captured && ply >= 24 && DEPART[moi][mv.piece].includes(mv.from)) return 'piece';
  if (mv.piece === 'p' && col(mv.to) >= 2 && col(mv.to) <= 5) {
    const attaque = [-1, 1].some((d) => {
      const f = col(mv.to) + d, r = rang(mv.to) + (moi === 'w' ? 1 : -1);
      if (f < 0 || f > 7 || r < 0 || r > 7) return false;
      const x = apres.get(nomCase(f, r));
      return x && x.type === 'p' && x.color === lui;
    });
    // Vraie poussée de rupture (audit 24 déc.) : une prise de pion (souvent une simple reprise) n'est plus « casser le centre ».
    if (!mv.captured && attaque) return 'centre';
  }
  if (mv.captured && mv.captured !== 'p' && VAL[mv.captured] === VAL[mv.piece]) return 'echange';
  const rk = roiDe(avant, lui);
  if (!mv.captured && rk && mv.piece !== 'p' && Math.max(Math.abs(col(mv.to) - col(rk)), Math.abs(rang(mv.to) - rang(rk))) <= 2) return 'roiAdverse';
  return null;
}

// Coups de la position, rangés par thème.
export function coupsParTheme(fen, ply) {
  const c = new Chess(fen);
  const t = {};
  for (const mv of c.moves({ verbose: true })) {
    const th = themeDuCoup(mv, ply);
    if (th) (t[th] ||= []).push(mv.san);
  }
  return t;
}

// Textes des plans (français, anglais). Le détail concret vient du coup (case, colonne), jamais d'un chiffre.
export const THEMES = {
  passe: { fr: 'Pousser ton pion passé', en: 'Push your passed pawn', pourquoi: ['Aucun pion adverse ne peut plus l’arrêter sur son chemin : chaque pas le rapproche de la promotion.', 'No enemy pawn can stop it any more: every step brings it closer to promotion.'] },
  case: { fr: 'Installer un cavalier sur une case forte', en: 'Plant a knight on a strong square', pourquoi: ['Le cavalier est protégé par un pion et aucun pion adverse ne peut le chasser.', 'The knight is protected by a pawn and no enemy pawn can chase it away.'] },
  colonne: { fr: 'Prendre la colonne ouverte avec une tour', en: 'Take the open file with a rook', pourquoi: ['Sur une colonne sans pion, la tour voit jusqu’au camp adverse.', 'On a file with no pawns, the rook sees all the way into the enemy camp.'] },
  piece: { fr: 'Sortir la pièce restée à la maison', en: 'Bring out the piece still at home', pourquoi: ['Une pièce encore sur sa case de départ ne joue pas : la sortir, c’est jouer avec une pièce de plus.', 'A piece still on its starting square does nothing: bringing it out is like playing with one more piece.'] },
  centre: { fr: 'Casser le centre avec un pion', en: 'Break in the centre with a pawn', pourquoi: ['Le pion attaque un pion adverse au centre : les lignes s’ouvrent pour tes pièces.', 'The pawn attacks an enemy pawn in the centre: lines open for your pieces.'] },
  echange: { fr: 'Échanger des pièces', en: 'Trade pieces', pourquoi: ['On échange une pièce contre une pièce de même valeur pour simplifier la position.', 'A piece is traded for one of the same value to simplify the position.'] },
  roiAdverse: { fr: 'Approcher tes pièces du roi adverse', en: 'Bring your pieces near the enemy king', pourquoi: ['La pièce vient tout près du roi adverse.', 'The piece comes right next to the enemy king.'] },
  roi: { fr: 'Activer ton roi', en: 'Activate your king', pourquoi: ['En finale, le roi ne risque plus grand-chose : au centre, il devient une pièce forte.', 'In the endgame the king is no longer in danger: in the centre it becomes a strong piece.'] },
};
export const ORDRE_THEMES = ['passe', 'case', 'colonne', 'piece', 'centre', 'echange', 'roiAdverse', 'roi'];

let cache = null;
export async function chargerMaitre(url = './data/maitre.json') {
  if (cache) return cache;
  const r = await fetch(url);
  if (!r.ok) throw new Error(`maitre ${r.status}`);
  cache = await r.json();
  return cache;
}

export function lire(store = globalThis.localStorage) {
  try { const v = JSON.parse(store?.getItem(CLE) || 'null'); return { faites: v?.faites || {} }; } catch { return { faites: {} }; }
}
export function enregistrer(etat, store = globalThis.localStorage) {
  try { store?.setItem(CLE, JSON.stringify(etat)); } catch { /* plein */ }
}
// Une position faite : réussie au moins une fois, on le garde.
export function noter(etat, id, ok, date = new Date().toISOString().slice(0, 10)) {
  const avant = etat.faites[id];
  etat.faites[id] = { ok: Boolean(ok || avant?.ok), fait: date };
  return etat;
}

// Ordre des 3 plans affichés : fixe pour une position, mais le bon n'est pas toujours au même endroit.
export function plansAffiches(pos) {
  const t = [pos.bon, ...pos.faux];
  const k = [...pos.id].reduce((n, ch) => n + ch.charCodeAt(0), 0) % 3;
  return [...t.slice(k), ...t.slice(0, k)];
}
