// Page vitrine (nouveaux visiteurs) : le piège de Légal joué tout seul sur l'échiquier de l'accueil.
// Ligne tirée de la fiche `ita-legal` (site/data/repertoires/italienne.js) ; chaque position est contrôlée par
// tests/unit/vitrine.test.mjs (coups légaux avec chess.js, mat final). Rien n'est calculé ici.

import { Chess } from '../vendor/chess.js';

// Départ : position après 5.h3 (1.e4 e5 2.Cf3 Cc6 3.Fc4 d6 4.Cc3 Fg4 5.h3).
export const LIGNE_LEGAL = 'e4 e5 Nf3 Nc6 Bc4 d6 Nc3 Bg4 h3 Bh5 Nxe5 Bxd1 Bxf7+ Ke7 Nd5';

// ton : 'bon' (coup juste), 'faute' (coup fautif), 'neutre' (coup forcé).
export const PIEGE_VITRINE = [
  { fen: 'r2qkbnr/ppp2ppp/2np4/4p3/2B1P1b1/2N2N1P/PPPP1PP1/R1BQK2R', de: 'h2', vers: 'h3', fr: '5.h3', en: '5.h3', ton: 'bon',
    texteFr: 'Les Blancs questionnent le Fou qui cloue le Cavalier.', texteEn: 'White questions the bishop pinning the knight.' },
  { fen: 'r2qkbnr/ppp2ppp/2np4/4p2b/2B1P3/2N2N1P/PPPP1PP1/R1BQK2R', de: 'g4', vers: 'h5', fr: '5…Fh5 ?', en: '5…Bh5?', ton: 'faute',
    texteFr: 'Le Fou garde le clouage… mais ce clouage n’est pas absolu.', texteEn: 'The bishop keeps the pin… but the pin is not absolute.' },
  { fen: 'r2qkbnr/ppp2ppp/2np4/4N2b/2B1P3/2N4P/PPPP1PP1/R1BQK2R', de: 'f3', vers: 'e5', fr: '6.Cxe5 !', en: '6.Nxe5!', ton: 'bon',
    texteFr: 'Le Cavalier saute et « offre » la Dame.', texteEn: 'The knight jumps and “offers” the queen.' },
  { fen: 'r2qkbnr/ppp2ppp/2np4/4N3/2B1P3/2N4P/PPPP1PP1/R1BbK2R', de: 'h5', vers: 'd1', fr: '6…Fxd1 ??', en: '6…Bxd1??', ton: 'faute',
    texteFr: 'Les Noirs prennent la Dame. C’est perdu.', texteEn: 'Black takes the queen. It’s lost.' },
  { fen: 'r2qkbnr/ppp2Bpp/2np4/4N3/4P3/2N4P/PPPP1PP1/R1BbK2R', de: 'c4', vers: 'f7', fr: '7.Fxf7+', en: '7.Bxf7+', ton: 'bon',
    texteFr: 'Échec : le Roi n’a qu’une case.', texteEn: 'Check: the king has only one square.' },
  { fen: 'r2q1bnr/ppp1kBpp/2np4/4N3/4P3/2N4P/PPPP1PP1/R1BbK2R', de: 'e8', vers: 'e7', fr: '7…Re7', en: '7…Ke7', ton: 'neutre',
    texteFr: 'Coup forcé.', texteEn: 'Forced.' },
  { fen: 'r2q1bnr/ppp1kBpp/2np4/3NN3/4P3/7P/PPPP1PP1/R1BbK2R', de: 'c3', vers: 'd5', fr: '8.Cd5#', en: '8.Nd5#', ton: 'bon',
    texteFr: 'Mat : trois pièces légères suffisent, la Dame n’était qu’un appât.', texteEn: 'Checkmate: three minor pieces are enough, the queen was just bait.' },
];

// 64 cases (a8 → h1) : { nom, clair, piece ('wN'…) ou '', rang (chiffre sur la colonne a), col (lettre sur la rangée 1) }.
export function positionDe(fen) {
  const cases = [];
  fen.split(' ')[0].split('/').forEach((ligne, r) => {
    let f = 0;
    for (const ch of ligne) {
      if (/\d/.test(ch)) {
        for (let k = 0; k < Number(ch); k++) cases.push(caseDe(r, f++, ''));
      } else {
        cases.push(caseDe(r, f++, (ch === ch.toUpperCase() ? 'w' : 'b') + ch.toUpperCase()));
      }
    }
  });
  return cases;
}

function caseDe(r, f, piece) {
  const col = 'abcdefgh'[f];
  return { nom: col + (8 - r), clair: (r + f) % 2 === 0, piece, rang: f === 0 ? String(8 - r) : '', col: r === 7 ? col : '' };
}

// Accueil ordinateur : position au bout de la ligne d'une fiche (« 1. e4 e5 2. Nf3 … »), avec son dernier coup.
// Renvoie { fen, de, vers, san, num, blanc } ou null si la ligne est vide ou illisible.
export function finDeLigne(ligne) {
  const c = new Chess();
  let dernier = null;
  for (const t of String(ligne || '').split(/\s+/)) {
    const san = t.replace(/^\d+\.+/, '').replace(/[?!]+$/, '');
    if (!san) continue;
    try { dernier = c.move(san); } catch { return null; }
  }
  if (!dernier) return null;
  const h = c.history().length;
  return { fen: c.fen(), de: dernier.from, vers: dernier.to, san: dernier.san, num: Math.ceil(h / 2), blanc: dernier.color === 'w' };
}

// Échiquier en HTML (mêmes classes que board.js : .sq.light/.dark, .last, .coord, .piece) ; `noir` : vu des Noirs.
export function plateauHtml(fen, { de = '', vers = '', tag = 'span', noir = false, coords = true } = {}) {
  const cases = positionDe(fen);
  if (noir) cases.reverse();
  return cases.map((c, i) => {
    const rang = coords && i % 8 === 0 ? c.nom[1] : '';
    const col = coords && i >= 56 ? c.nom[0] : '';
    return `<${tag} class="sq ${c.clair ? 'light' : 'dark'}${de === c.nom || vers === c.nom ? ' last' : ''}">${
      rang ? `<span class="coord rank">${rang}</span>` : ''}${col ? `<span class="coord file">${col}</span>` : ''}${
      c.piece ? `<span class="piece" data-key="${c.piece}" style="background-image:url(./pieces/verre/${c.piece}.webp)"></span>` : ''}</${tag}>`;
  }).join('');
}

// Flèche SVG posée sur un échiquier (coordonnées en cases, 8 × 8) ; `noir` : échiquier vu des Noirs.
export function flecheSvg(de, vers, { noir = false, couleur = 'best' } = {}) {
  if (!/^[a-h][1-8]$/.test(de || '') || !/^[a-h][1-8]$/.test(vers || '')) return '';
  const xy = (c) => {
    const x = 'abcdefgh'.indexOf(c[0]); const y = 8 - Number(c[1]);
    return noir ? [7 - x + 0.5, 7 - y + 0.5] : [x + 0.5, y + 0.5];
  };
  const [x1, y1] = xy(de); const [x2, y2] = xy(vers);
  return `<svg class="mini-fleche mini-fleche-${couleur}" viewBox="0 0 8 8" aria-hidden="true"><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/><circle cx="${x2}" cy="${y2}" r=".26"/></svg>`;
}

// Moment clé d'un piège de fiche (ligne SAN avec « ? » sur le coup fautif) :
// 'tendre' (punition) → position APRÈS la faute de l'adversaire, flèche = la punition (coup suivant) ;
// 'eviter' (piège)   → position AVANT notre faute, flèche = le coup fautif à ne pas jouer.
export function momentPiege(ligne, type = 'tendre') {
  const toks = String(ligne || '').split(/\s+/).map((t) => t.replace(/^\d+\.+/, '')).filter(Boolean);
  const i = toks.findIndex((t) => /\?$/.test(t));
  if (i < 0) return null;
  const c = new Chess();
  try {
    for (let k = 0; k < i; k++) c.move(toks[k].replace(/[?!]+$/, ''));
    if (type === 'eviter') {
      const m = c.move(toks[i].replace(/[?!]+$/, ''));
      c.undo();
      return { fen: c.fen(), de: m.from, vers: m.to, faute: m.san };
    }
    const faute = c.move(toks[i].replace(/[?!]+$/, ''));
    const suite = toks[i + 1] ? c.move(toks[i + 1].replace(/[?!]+$/, '')) : null;
    if (suite) c.undo();
    return { fen: c.fen(), de: suite?.from || '', vers: suite?.to || '', faute: faute.san, reponse: suite?.san || '' };
  } catch { return null; }
}
