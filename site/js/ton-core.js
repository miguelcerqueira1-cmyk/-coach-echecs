// Ton positif sur les erreurs : phrases encourageantes et variées, indice VRAI tiré de la position
// (pièce qui joue, prise, échec : calculés par chess.js, jamais inventés), séries de bons coups.
// Fonctions pures (testées) : la langue est passée en argument ('fr' | 'en').
import { Chess } from '../vendor/chess.js';

const T = (lang, fr, en) => (lang === 'en' ? en : fr);

// Phrases [fr, en] ; on tourne dans la liste pour ne pas répéter la même phrase.
export const PHRASES = {
  erreur: [
    ['Presque ! Encore un essai.', 'Almost! One more try.'],
    ['Pas celui-là, mais tu cherches bien.', 'Not that one, but you’re looking in the right way.'],
    ['Pas grave, on se trompe tous. Réessaie !', 'No problem, everyone makes mistakes. Try again!'],
    ['Pas tout à fait. Prends ton temps.', 'Not quite. Take your time.'],
  ],
  montre: [
    ['Pas grave : c’est celui-ci, la flèche verte le montre. Joue-le, tu le retiendras !', 'No problem: it’s this one, the green arrow shows it. Play it and you’ll remember it!'],
    ['On apprend comme ça : c’est la flèche verte. À toi de le jouer !', 'That’s how we learn: it’s the green arrow. Your turn to play it!'],
  ],
  trouveApres: [
    ['Trouvé ! C’est en se trompant qu’on retient.', 'Found it! Mistakes are how we remember.'],
    ['Voilà ! Tu ne l’oublieras plus.', 'There you go! You won’t forget it now.'],
    ['C’est ça ! Bien rattrapé.', 'That’s it! Nice recovery.'],
  ],
};

export function phrase(cle, n, lang = 'fr') {
  const l = PHRASES[cle];
  const p = l[((n % l.length) + l.length) % l.length];
  return T(lang, p[0], p[1]);
}

const NOMS = {
  p: ['ton pion', 'your pawn'], n: ['ton cavalier', 'your knight'], b: ['ton fou', 'your bishop'],
  r: ['ta tour', 'your rook'], q: ['ta dame', 'your queen'], k: ['ton roi', 'your king'],
};

// Indice vrai sur le bon coup : quelle pièce joue, et si elle prend ou fait échec (chess.js).
export function indiceCoup(fen, uci, lang = 'fr') {
  let mv = null;
  try {
    const c = new Chess(fen);
    mv = c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] || 'q' });
  } catch { return ''; }
  if (!mv) return '';
  const nom = T(lang, ...NOMS[mv.piece]);
  if (mv.flags.includes('k') || mv.flags.includes('q')) return T(lang, 'Indice : c’est le moment de roquer.', 'Hint: it’s time to castle.');
  if (/#$/.test(mv.san)) return T(lang, `Indice : ${nom} peut faire échec et mat.`, `Hint: ${nom} can deliver checkmate.`);
  if (mv.captured) return T(lang, `Indice : c’est une prise avec ${nom}.`, `Hint: it’s a capture with ${nom}.`);
  if (/\+$/.test(mv.san)) return T(lang, `Indice : ${nom} peut faire échec.`, `Hint: ${nom} can give check.`);
  return T(lang, `Indice : c’est un coup de ${nom}.`, `Hint: it’s a move by ${nom}.`);
}

// Série de bons coups du premier coup : un mot d'encouragement à 3, 5, 10, puis tous les 10.
export function messageSerie(n, lang = 'fr') {
  if (n === 3) return T(lang, '3 d’affilée !', '3 in a row!');
  if (n === 5) return T(lang, '5 d’affilée, tu es lancé !', '5 in a row, you’re on a roll!');
  if (n >= 10 && n % 10 === 0) return T(lang, `${n} d’affilée, impressionnant !`, `${n} in a row, impressive!`);
  return '';
}

// Pourquoi mon coup est moins bon (leçons) : tiré UNIQUEMENT de la réponse calculée par Stockfish (pv, après mon
// coup) et rejouée par chess.js. ecart = perte en centipions par rapport au coup de la leçon (null si inconnue),
// mat = l'adversaire a un mat. Matériel compté sur la ligne rejouée (fin sur un de mes coups pour ne pas couper un
// échange). Rien d'affirmé sans le calcul : écart faible → « se joue aussi » ; inconnu → ''.
const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const FR_PIECE = { N: 'C', B: 'F', R: 'T', Q: 'D', K: 'R' };
const sanLang = (san, lang) => (lang === 'en' ? san : san.replace(/[NBRQK]/g, (x) => FR_PIECE[x]).replace(/=([NBRQ])/, (m, x) => `=${FR_PIECE[x]}`));
function bilan(c, moi) {
  let v = 0;
  for (const rang of c.board()) for (const p of rang) if (p) v += (p.color === moi ? 1 : -1) * VAL[p.type];
  return v;
}

export function pourquoiMauvais({ fen, uci, pv = [], ecart = null, mat = false, lang = 'fr' }) {
  let c;
  try {
    c = new Chess(fen);
    if (!c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] || 'q' })) return '';
  } catch { return ''; }
  const moi = new Chess(fen).turn();
  const moiSan = sanLang(c.history().at(-1), lang);
  const avant = bilan(new Chess(fen), moi);
  const coups = [];
  const bilans = [];
  for (const u of pv.slice(0, 4)) {
    let mv = null;
    try { mv = c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] || 'q' }); } catch { mv = null; }
    if (!mv) break;
    coups.push(mv.san);
    bilans.push(bilan(c, moi));
  }
  if (!coups.length) return '';
  const rep = sanLang(coups[0], lang);
  if (mat) return T(lang, `Après ${moiSan}, l’adversaire répond ${rep} et a un mat forcé.`, `After ${moiSan}, your opponent plays ${rep} and has a forced mate.`);
  if (ecart == null) return '';
  if (ecart < 60) return T(lang, 'Ce coup se joue aussi, mais ce n’est pas celui de la leçon.', 'This move is playable too, but it’s not the one in this lesson.');
  // Bilan après mon dernier coup de la ligne (nombre pair de coups rejoués), sinon après sa réponse.
  const n = bilans.length >= 2 ? bilans.length - (bilans.length % 2) : 1;
  const perte = avant - bilans[n - 1];
  if (perte >= 8 && ecart >= 500) return T(lang, `Après ${moiSan}, l’adversaire répond ${rep} et gagne ta dame.`, `After ${moiSan}, your opponent plays ${rep} and wins your queen.`);
  if (perte >= 3 && ecart >= 200) return T(lang, `Après ${moiSan}, l’adversaire répond ${rep} et gagne une pièce.`, `After ${moiSan}, your opponent plays ${rep} and wins a piece.`);
  if (perte === 2 && ecart >= 150) return T(lang, `Après ${moiSan}, l’adversaire répond ${rep} et gagne la qualité.`, `After ${moiSan}, your opponent plays ${rep} and wins the exchange.`);
  if (perte >= 1 && ecart >= 70) return T(lang, `Après ${moiSan}, l’adversaire répond ${rep} et gagne un pion.`, `After ${moiSan}, your opponent plays ${rep} and wins a pawn.`);
  if (ecart >= 150) return T(lang, `Après ${moiSan}, l’adversaire répond ${rep} et prend l’avantage.`, `After ${moiSan}, your opponent plays ${rep} and takes the advantage.`);
  return T(lang, `Après ${moiSan}, l’adversaire répond ${rep} : ta position devient moins bonne.`, `After ${moiSan}, your opponent plays ${rep}: your position gets worse.`);
}
