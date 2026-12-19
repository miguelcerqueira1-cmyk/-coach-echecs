// « Apprendre à jouer » : parcours en 5 mondes pour qui ne connaît pas les règles (maquette validée le 2026-12-19,
// https://claude.ai/artifact/9GDJhvDM7SY7gdrXhxkWQo). Gratuit en entier, même texte pour tous (adultes et enfants),
// aucun chiffre de niveau : le pion monte d'une rangée par monde fini, jusqu'à la promotion en Dame.
// Logique pure (testée) : contenu des cours, exercices tirés au hasard (graine), étoiles, révisions conseillées
// (jamais bloquantes), examen de fin de monde. Toutes les règles (coups permis, prises, roque, prise en passant,
// promotion) sont calculées par chess.js : rien n'est écrit à la main.
import { Chess } from '../vendor/chess.js';

export const KEY = 'coach-echecs:mondes-v1';
const T = (lang, fr, en) => (lang === 'en' ? en : fr);
const FILES = 'abcdefgh';

// ---------- Les 5 mondes (seul le 1er a ses cours pour l'instant) ----------
export const MONDES = [
  { n: 1, titre: ['Les pièces', 'The pieces'], sous: ['Comment bouge chaque pièce', 'How each piece moves'] },
  { n: 2, titre: ['Le roi', 'The king'], sous: ['Échec, mat, pat', 'Check, mate, stalemate'] },
  { n: 3, titre: ['Ne rien donner', 'Give nothing away'], sous: ['Pièces en prise, échanges', 'Hanging pieces, trades'] },
  { n: 4, titre: ['Bien commencer', 'A good start'], sous: ['Le centre, sortir ses pièces, roquer', 'The centre, developing, castling'] },
  { n: 5, titre: ['Les coups qui gagnent', 'Winning moves'], sous: ['Fourchette, clouage, mats simples', 'Forks, pins, simple mates'] },
];

// Rangée du pion (marche du pion) : 2 au départ, double pas après le monde 1, puis une rangée par monde ; 8 = Dame.
export const rangeePion = (mondesFinis) => (mondesFinis <= 0 ? 2 : Math.min(8, 3 + mondesFinis));

// ---------- Hasard reproductible ----------
export function hasard(graine) {
  let a = (typeof graine === 'number' ? graine : [...String(graine)].reduce((h, c) => (Math.imul(h ^ c.charCodeAt(0), 2654435761) >>> 0), 7)) >>> 0;
  const r = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  r.int = (n) => Math.floor(r() * n);
  r.pick = (arr) => arr[r.int(arr.length)];
  r.shuffle = (arr) => { const x = [...arr]; for (let i = x.length - 1; i > 0; i--) { const j = r.int(i + 1); [x[i], x[j]] = [x[j], x[i]]; } return x; };
  return r;
}

const TOUTES = [...FILES].flatMap((f) => [1, 2, 3, 4, 5, 6, 7, 8].map((r) => `${f}${r}`));
// Un pion ne se pose jamais sur la 1re ou la 8e rangée (position impossible, refusée par chess.js).
const MILIEU = TOUTES.filter((s) => s[1] >= '2' && s[1] <= '7');
const couleurCase = (sq) => (FILES.indexOf(sq[0]) + Number(sq[1])) % 2; // 0 = case foncée (a1)

// Position (FEN) à partir d'un dictionnaire { case: 'P' | 'n' … } (majuscule = Blancs), Blancs au trait.
export function fenDe(pieces, { roque = '-', ep = '-' } = {}) {
  const rangs = [];
  for (let r = 8; r >= 1; r--) {
    let s = ''; let vide = 0;
    for (const f of FILES) {
      const p = pieces[`${f}${r}`];
      if (p) { if (vide) s += vide; vide = 0; s += p; } else vide++;
    }
    if (vide) s += vide;
    rangs.push(s);
  }
  return `${rangs.join('/')} w ${roque} ${ep} 0 1`;
}
// chess.js accepte une position sans roi (exercices d'une pièce seule) : skipValidation.
export const partie = (fen) => new Chess(fen, { skipValidation: true });
export const destinations = (fen, from) => partie(fen).moves({ square: from, verbose: true }).map((m) => m.to);
// Après un coup des Blancs, on rend le trait aux Blancs (exercices où l'on joue seul).
export const auxBlancs = (fen) => { const p = fen.split(' '); p[1] = 'w'; p[3] = '-'; return p.join(' '); };

// Nombre minimal de coups pour manger toutes les étoiles (parcours en largeur, chess.js pour les coups).
export function optimumEtoiles(fen, from, etoiles) {
  const cle = (sq, reste) => `${sq}|${[...reste].sort().join(',')}`;
  const pieces = partie(fen);
  const p = pieces.get(from);
  const base = {};
  for (const row of pieces.board()) for (const x of row) if (x && x.square !== from) base[x.square] = x.color === 'w' ? x.type.toUpperCase() : x.type;
  const file = [[from, new Set(etoiles), 0]];
  const vu = new Set([cle(from, etoiles)]);
  while (file.length) {
    const [sq, reste, d] = file.shift();
    if (!reste.size) return d;
    const fenIci = fenDe({ ...base, [sq]: p.type.toUpperCase() });
    for (const to of destinations(fenIci, sq)) {
      const r2 = new Set(reste); r2.delete(to);
      const k = cle(to, r2);
      if (!vu.has(k)) { vu.add(k); file.push([to, r2, d + 1]); }
    }
  }
  return Infinity;
}

// ---------- Fabriques d'exercices ----------
const NOMS = { r: ['la tour', 'the rook'], b: ['le fou', 'the bishop'], q: ['la dame', 'the queen'], k: ['le roi', 'the king'], n: ['le cavalier', 'the knight'], p: ['le pion', 'the pawn'] };
export const nomPiece = (t, lang = 'fr') => NOMS[t][lang === 'en' ? 1 : 0];

function exEtoiles(rng, type, { nb = 2, bloqueurs = 0 } = {}) {
  for (let essai = 0; essai < 50; essai++) {
    const from = rng.pick(TOUTES);
    const libres = TOUTES.filter((s) => s !== from && (type !== 'b' || couleurCase(s) === couleurCase(from)));
    const etoiles = rng.shuffle(libres).slice(0, nb);
    const pieces = { [from]: type.toUpperCase() };
    for (const s of rng.shuffle(libres.filter((x) => !etoiles.includes(x) && MILIEU.includes(x))).slice(0, bloqueurs)) pieces[s] = 'P';
    const fen = fenDe(pieces);
    const opt = optimumEtoiles(fen, from, etoiles);
    if (opt >= nb && opt <= nb + 3 && opt !== Infinity) return { type: 'etoiles', piece: type, fen, from, etoiles, optimum: opt };
  }
  return null;
}

// « Ta pièce peut-elle aller sur la case marquée ? » (oui / non, réponse donnée par chess.js).
function exOuiNon(rng, type, { obstacles = true } = {}) {
  for (let essai = 0; essai < 50; essai++) {
    const from = type === 'p' ? rng.pick(TOUTES.filter((s) => s[1] >= '2' && s[1] <= '6')) : rng.pick(TOUTES);
    const pieces = { [from]: type.toUpperCase() };
    if (obstacles) for (const s of rng.shuffle(MILIEU.filter((x) => x !== from)).slice(0, type === 'p' ? 2 : 3)) pieces[s] = type !== 'p' && rng() < 0.5 ? 'P' : rng.pick(['p', 'n', 'b']);
    const fen = fenDe(pieces);
    const dest = destinations(fen, from);
    const oui = rng() < 0.5;
    const pool = oui ? dest : TOUTES.filter((s) => s !== from && !dest.includes(s) && !pieces[s]?.match(/[A-Z]/));
    // « Non » parlant : une case sur la même ligne / diagonale / près de la pièce, pas n'importe où.
    const proches = pool.filter((s) => Math.abs(FILES.indexOf(s[0]) - FILES.indexOf(from[0])) <= 3 && Math.abs(s[1] - from[1]) <= 3);
    const liste = proches.length ? proches : pool;
    if (!liste.length) continue;
    return { type: 'ouinon', piece: type, fen, from, cible: rng.pick(liste), reponse: oui };
  }
  return null;
}

// Prendre une pièce noire : au moins une prise possible (chess.js), n'importe laquelle est juste.
function exPrendre(rng, types) {
  for (let essai = 0; essai < 80; essai++) {
    const type = rng.pick(types);
    const from = type === 'p' ? rng.pick(TOUTES.filter((s) => s[1] >= '2' && s[1] <= '6')) : rng.pick(TOUTES);
    const pieces = { [from]: type.toUpperCase() };
    for (const s of rng.shuffle(MILIEU.filter((x) => x !== from)).slice(0, 3 + rng.int(2))) pieces[s] = rng.pick(['p', 'n', 'b', 'r']);
    const fen = fenDe(pieces);
    const prises = partie(fen).moves({ square: from, verbose: true }).filter((m) => m.captured);
    if (prises.length >= 1 && prises.length <= 2) return { type: 'prendre', piece: type, fen, from };
  }
  return null;
}

export const VALEURS = { p: 1, n: 3, b: 3, r: 5, q: 9 };
// Deux prises possibles, pièces noires non protégées (pas d'autres pièces noires) : prends la plus précieuse.
function exMieux(rng) {
  for (let essai = 0; essai < 120; essai++) {
    const type = rng.pick(['q', 'r', 'b', 'n']);
    const from = rng.pick(TOUTES);
    const pieces = { [from]: type.toUpperCase() };
    const noirs = rng.shuffle(['p', 'n', 'b', 'r', 'q']).slice(0, 2);
    const cases = rng.shuffle(MILIEU.filter((x) => x !== from)).slice(0, 2);
    if (VALEURS[noirs[0]] === VALEURS[noirs[1]]) continue;
    cases.forEach((s, i) => { pieces[s] = noirs[i]; });
    const fen = fenDe(pieces);
    const prises = partie(fen).moves({ square: from, verbose: true }).filter((m) => m.captured);
    if (prises.length !== 2) continue;
    const best = prises.reduce((a, m) => (VALEURS[m.captured] > VALEURS[a.captured] ? m : a));
    return { type: 'mieux', piece: type, fen, from, bonne: best.to };
  }
  return null;
}

// « Touche toutes les cases où ta pièce peut aller » (la liste vient de chess.js).
function exToutes(rng, type) {
  for (let essai = 0; essai < 50; essai++) {
    const from = type === 'p' ? rng.pick(['b2', 'c2', 'd2', 'e2', 'f2', 'g2', 'c3', 'd4', 'e4', 'f3']) : rng.pick(TOUTES);
    const pieces = { [from]: type.toUpperCase() };
    for (const s of rng.shuffle(MILIEU.filter((x) => x !== from)).slice(0, type === 'p' ? 2 : 1 + rng.int(2))) pieces[s] = rng.pick(['p', 'n', 'P']);
    const fen = fenDe(pieces);
    const cases = destinations(fen, from);
    if (cases.length >= 2 && cases.length <= (type === 'q' ? 16 : 12)) return { type: 'toutes', piece: type, fen, from, cases };
  }
  return null;
}
function exCase(rng) { return { type: 'case', cible: rng.pick(TOUTES) }; }

function exChoix(question, options, bonne, extra = {}) { return { type: 'choix', question, options, bonne, ...extra }; }

// Positions réelles (avec les rois) pour les coups spéciaux. Variantes tirées au hasard puis vérifiées par chess.js.
function exPromotion(rng) {
  for (let essai = 0; essai < 60; essai++) {
    const f = rng.pick([...FILES]);
    const pieces = { [`${f}7`]: 'P', e1: 'K' };
    const kn = rng.pick(['a8', 'h8', 'a6', 'h6', 'c5', 'f5'].filter((s) => s[0] !== f && Math.abs(FILES.indexOf(s[0]) - FILES.indexOf(f)) > 1));
    if (!kn) continue;
    pieces[kn] = 'k';
    const fen = fenDe(pieces);
    try { const c = new Chess(fen); if (c.moves({ verbose: true }).some((m) => m.promotion)) return { type: 'coup', special: 'promotion', fen }; } catch { /* position refusée : on retire */ }
  }
  return null;
}
function exRoque(rng) {
  const cote = rng.pick(['k', 'q']);
  const pieces = { e1: 'K', h1: 'R', a1: 'R', f2: 'P', g2: 'P', h2: 'P', a2: 'P', b2: 'P', c2: 'P', e8: 'k', d7: 'p', e7: 'p' };
  if (cote === 'k') { delete pieces.a1; } else { delete pieces.h1; }
  if (rng() < 0.5) pieces.d2 = 'P';
  const fen = fenDe(pieces, { roque: cote === 'k' ? 'K' : 'Q' });
  const c = new Chess(fen);
  if (!c.moves({ verbose: true }).some((m) => m.flags.includes(cote))) return null;
  return { type: 'coup', special: 'roque', fen };
}
// « Peux-tu roquer ici ? » : roi déjà bougé, en échec, case de passage attaquée, pièce entre les deux… (chess.js).
const RAISONS_ROQUE = {
  0: ['Rien ne l’empêche : le roi va en g1 et la tour en f1.', 'Nothing stops it: the king goes to g1 and the rook to f1.'],
  2: ['Le roi est en échec (la tour noire l’attaque) : on ne roque pas pour sortir d’un échec.', 'The king is in check (the black rook attacks it): you can’t castle out of check.'],
  3: ['La tour noire attaque la case f1, où le roi doit passer.', 'The black rook attacks f1, which the king must cross.'],
  4: ['Il y a une pièce entre le roi et la tour.', 'There is a piece between the king and the rook.'],
};
function exRoqueQuestion(rng) {
  const cas = rng.pick([0, 2, 3, 4]); // (un roi « qui a déjà bougé » ne se voit pas sur l'échiquier : pas posé)
  const pieces = { e1: 'K', h1: 'R', f2: 'P', g2: 'P', h2: 'P', e8: 'k' };
  const roque = 'K';
  if (cas === 2) pieces.e5 = 'r'; // le roi est en échec
  if (cas === 3) { delete pieces.f2; pieces.f5 = 'r'; } // la case f1 est attaquée
  if (cas === 4) pieces.g1 = 'N'; // une pièce entre le roi et la tour
  const fen = fenDe(pieces, { roque });
  const c = new Chess(fen);
  const peut = c.moves({ verbose: true }).some((m) => m.flags.includes('k'));
  return { type: 'choix', fen, question: ['Les Blancs peuvent-ils roquer (petit roque) ici ?', 'Can White castle (kingside) here?'], options: [['Oui', 'Yes'], ['Non', 'No']], bonne: peut ? 0 : 1, raison: RAISONS_ROQUE[cas] };
}
function exPassant(rng) {
  for (let essai = 0; essai < 40; essai++) {
    const f = rng.pick([...'bcdefg']);
    const g = rng.pick([-1, 1]);
    const fn = FILES[FILES.indexOf(f) + g];
    const pieces = { [`${f}5`]: 'P', [`${fn}5`]: 'p', g1: 'K', b8: 'k' };
    const fen = fenDe(pieces, { ep: `${fn}6` });
    try {
      const c = new Chess(fen);
      if (c.moves({ verbose: true }).some((m) => m.flags.includes('e'))) return { type: 'coup', special: 'passant', fen, fleche: { from: `${fn}7`, to: `${fn}5` } };
    } catch { /* suivant */ }
  }
  return null;
}

// ---------- Monde 1 : les cours ----------
// Explication : 2 ou 3 écrans { texte [fr, en], pieces (position), points (cases montrées), fleches }.
// memo : 3 phrases à retenir. exercices(rng) : la liste (≈ 12) tirée au hasard, différente à chaque fois.
const R = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).filter(Boolean);
const montrer = (fen, from) => destinations(fen, from);

export const COURS = {
  1: [
    {
      id: 'echiquier', titre: ['L’échiquier', 'The board'], sous: ['Lignes, colonnes, cases', 'Rows, columns, squares'],
      explication: [
        { texte: ['L’échiquier a 64 cases, claires et foncées. On le pose toujours avec une case claire en bas à droite.', 'The board has 64 squares, light and dark. It always goes with a light square in the bottom right corner.'], pieces: {} },
        { texte: ['Chaque colonne a une lettre (de a à h) et chaque rangée un chiffre (de 1 à 8). Une case, c’est sa lettre puis son chiffre : ici, la case e4.', 'Each column has a letter (a to h) and each row a number (1 to 8). A square is its letter then its number: here, square e4.'], pieces: {}, points: ['e4'] },
        { texte: ['Les Blancs commencent en bas (rangées 1 et 2), les Noirs en haut (rangées 7 et 8). Les Blancs jouent toujours le premier coup.', 'White starts at the bottom (rows 1 and 2), Black at the top (rows 7 and 8). White always makes the first move.'], fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1' },
      ],
      memo: [['64 cases : 8 colonnes (a à h) et 8 rangées (1 à 8).', '64 squares: 8 columns (a to h) and 8 rows (1 to 8).'], ['Une case = une lettre puis un chiffre, comme e4.', 'A square = a letter then a number, like e4.'], ['Les Blancs commencent la partie.', 'White starts the game.']],
      exercices: (rng) => [...R(4, () => exCase(rng)), exChoix(['Combien de cases a l’échiquier ?', 'How many squares does the board have?'], [['32', '32'], ['64', '64'], ['100', '100']], 1), exChoix(['Qui joue le premier coup ?', 'Who makes the first move?'], [['Les Blancs', 'White'], ['Les Noirs', 'Black']], 0)],
    },
    {
      id: 'tour', titre: ['La tour', 'The rook'], sous: ['Tout droit, aussi loin qu’elle veut', 'Straight lines, as far as it likes'],
      explication: [
        { texte: ['La tour avance tout droit : en haut, en bas, à gauche ou à droite, d’autant de cases qu’elle veut. Les points montrent où elle peut aller.', 'The rook moves in straight lines: up, down, left or right, as many squares as it likes. The dots show where it can go.'], pieces: { d4: 'R' }, points: montrer(fenDe({ d4: 'R' }), 'd4') },
        { texte: ['Elle ne saute jamais par-dessus une pièce : une pièce sur son chemin l’arrête.', 'It never jumps over a piece: a piece in its way stops it.'], pieces: { d4: 'R', d6: 'P', f4: 'P' }, points: montrer(fenDe({ d4: 'R', d6: 'P', f4: 'P' }), 'd4') },
      ],
      memo: [['La tour va tout droit, en ligne ou en colonne.', 'The rook goes straight, along a row or a column.'], ['Aussi loin qu’elle veut…', 'As far as it likes…'], ['… mais elle ne saute pas par-dessus les pièces.', '… but it does not jump over pieces.']],
      exercices: (rng) => [...R(3, (i) => exEtoiles(rng, 'r', { nb: 2 + (i > 0 ? 1 : 0), bloqueurs: i > 1 ? 2 : 0 })), exToutes(rng, 'r'), ...R(2, () => exOuiNon(rng, 'r'))],
    },
    {
      id: 'fou', titre: ['Le fou', 'The bishop'], sous: ['En diagonale', 'Diagonally'],
      explication: [
        { texte: ['Le fou avance en diagonale, d’autant de cases qu’il veut.', 'The bishop moves diagonally, as many squares as it likes.'], pieces: { d4: 'B' }, points: montrer(fenDe({ d4: 'B' }), 'd4') },
        { texte: ['Il reste toujours sur la même couleur de case : un fou qui part d’une case foncée ne va jamais sur une case claire.', 'It always stays on the same colour: a bishop that starts on a dark square never reaches a light one.'], pieces: { c1: 'B', f1: 'B' } },
        { texte: ['Comme la tour, il ne saute pas par-dessus les pièces.', 'Like the rook, it does not jump over pieces.'], pieces: { d4: 'B', f6: 'P' }, points: montrer(fenDe({ d4: 'B', f6: 'P' }), 'd4') },
      ],
      memo: [['Le fou va en diagonale, aussi loin qu’il veut.', 'The bishop goes diagonally, as far as it likes.'], ['Il reste toujours sur la même couleur.', 'It always stays on the same colour.'], ['Il ne saute pas par-dessus les pièces.', 'It does not jump over pieces.']],
      exercices: (rng) => [...R(3, (i) => exEtoiles(rng, 'b', { nb: 2 + (i > 0 ? 1 : 0), bloqueurs: i > 1 ? 2 : 0 })), exToutes(rng, 'b'), ...R(2, () => exOuiNon(rng, 'b'))],
    },
    {
      id: 'dame', titre: ['La dame', 'The queen'], sous: ['La tour et le fou à la fois', 'Rook and bishop together'],
      explication: [
        { texte: ['La dame bouge comme une tour ET comme un fou : tout droit ou en diagonale, aussi loin qu’elle veut. C’est la pièce la plus forte.', 'The queen moves like a rook AND a bishop: straight or diagonally, as far as she likes. She is the strongest piece.'], pieces: { d4: 'Q' }, points: montrer(fenDe({ d4: 'Q' }), 'd4') },
        { texte: ['Elle non plus ne saute pas par-dessus les pièces.', 'She does not jump over pieces either.'], pieces: { d4: 'Q', d6: 'P', f6: 'P' }, points: montrer(fenDe({ d4: 'Q', d6: 'P', f6: 'P' }), 'd4') },
      ],
      memo: [['La dame = la tour + le fou.', 'The queen = rook + bishop.'], ['Tout droit ou en diagonale, aussi loin qu’elle veut.', 'Straight or diagonally, as far as she likes.'], ['C’est la pièce la plus forte : ne la perds pas !', 'She is the strongest piece: don’t lose her!']],
      exercices: (rng) => [...R(3, (i) => exEtoiles(rng, 'q', { nb: 3, bloqueurs: i > 1 ? 3 : 0 })), exToutes(rng, 'q'), ...R(2, () => exOuiNon(rng, 'q'))],
    },
    {
      id: 'roi', titre: ['Le roi', 'The king'], sous: ['Une case, dans tous les sens', 'One square, any direction'],
      explication: [
        { texte: ['Le roi avance d’une seule case, dans n’importe quel sens.', 'The king moves just one square, in any direction.'], pieces: { d4: 'K' }, points: montrer(fenDe({ d4: 'K' }), 'd4') },
        { texte: ['C’est la pièce la plus importante : si ton roi est pris au piège (mat), tu perds la partie. On verra ça dans le monde 2.', 'He is the most important piece: if your king is trapped (checkmate), you lose the game. We’ll see that in world 2.'], pieces: { e1: 'K' }, points: montrer(fenDe({ e1: 'K' }), 'e1') },
      ],
      memo: [['Le roi fait une case, dans tous les sens.', 'The king moves one square, in any direction.'], ['Il est lent, mais c’est la pièce la plus importante.', 'He is slow, but he is the most important piece.'], ['Roi pris au piège = partie perdue.', 'King trapped = game lost.']],
      exercices: (rng) => [...R(3, (i) => exEtoiles(rng, 'k', { nb: 2 + (i > 0 ? 1 : 0) })), exToutes(rng, 'k'), ...R(2, () => exOuiNon(rng, 'k', { obstacles: false }))],
    },
    {
      id: 'cavalier', titre: ['Le cavalier', 'The knight'], sous: ['Le saut en L', 'The L-shaped jump'],
      explication: [
        { texte: ['Le cavalier saute en « L » : deux cases tout droit, puis une sur le côté.', 'The knight jumps in an “L”: two squares straight, then one to the side.'], pieces: { d4: 'N' }, points: montrer(fenDe({ d4: 'N' }), 'd4') },
        { texte: ['C’est la seule pièce qui peut sauter par-dessus les autres.', 'It is the only piece that can jump over others.'], pieces: { d4: 'N', c4: 'P', d5: 'P', e4: 'P', d3: 'P', c5: 'P', e5: 'P', c3: 'P', e3: 'P' }, points: montrer(fenDe({ d4: 'N', c4: 'P', d5: 'P', e4: 'P', d3: 'P', c5: 'P', e5: 'P', c3: 'P', e3: 'P' }), 'd4') },
        { texte: ['Au bord, il a beaucoup moins de cases : un cavalier est plus fort au centre.', 'On the edge, he has far fewer squares: a knight is stronger in the centre.'], pieces: { a1: 'N' }, points: montrer(fenDe({ a1: 'N' }), 'a1') },
      ],
      memo: [['Le cavalier saute en L : 2 cases + 1 sur le côté.', 'The knight jumps in an L: 2 squares + 1 to the side.'], ['Il peut sauter par-dessus les pièces.', 'He can jump over pieces.'], ['Il est plus fort au centre qu’au bord.', 'He is stronger in the centre than on the edge.']],
      exercices: (rng) => [...R(3, (i) => exEtoiles(rng, 'n', { nb: 2 + (i > 0 ? 1 : 0), bloqueurs: i > 1 ? 3 : 0 })), exToutes(rng, 'n'), ...R(2, () => exOuiNon(rng, 'n'))],
    },
    {
      id: 'pion', titre: ['Le pion', 'The pawn'], sous: ['Avancer, prendre en biais', 'Forward, capture diagonally'],
      explication: [
        { texte: ['Le pion avance tout droit d’une case, jamais en arrière. Depuis sa case de départ, il peut avancer de deux cases.', 'The pawn moves straight ahead one square, never backwards. From its starting square, it may move two squares.'], pieces: { e2: 'P' }, points: montrer(fenDe({ e2: 'P' }), 'e2') },
        { texte: ['Une pièce juste devant lui le bloque : il ne peut pas prendre tout droit.', 'A piece right in front of it blocks it: it cannot capture straight ahead.'], pieces: { d4: 'P', d5: 'p' } },
        { texte: ['Il prend en biais : une case en diagonale vers l’avant.', 'It captures diagonally: one square forward on the diagonal.'], pieces: { d4: 'P', c5: 'p', e5: 'n', d5: 'p' }, points: montrer(fenDe({ d4: 'P', c5: 'p', e5: 'n', d5: 'p' }), 'd4') },
      ],
      memo: [['Le pion avance d’une case (deux au premier coup).', 'The pawn moves one square (two on its first move).'], ['Il ne recule jamais.', 'It never moves backwards.'], ['Il prend en biais, vers l’avant.', 'It captures diagonally, forward.']],
      exercices: (rng) => [...R(2, () => exOuiNon(rng, 'p')), exToutes(rng, 'p'), ...R(3, () => exPrendre(rng, ['p']))],
    },
    {
      id: 'prendre', titre: ['Prendre une pièce', 'Capturing'], sous: ['Prendre la place d’une pièce adverse', 'Take an enemy piece’s square'],
      explication: [
        { texte: ['Pour prendre, ta pièce va sur la case d’une pièce adverse. La pièce prise quitte l’échiquier.', 'To capture, your piece moves onto an enemy piece’s square. The captured piece leaves the board.'], pieces: { d4: 'R', d7: 'n' }, fleches: [{ from: 'd4', to: 'd7' }] },
        { texte: ['Chaque pièce prend comme elle bouge (sauf le pion, qui prend en biais). On ne prend jamais ses propres pièces.', 'Each piece captures the way it moves (except the pawn, which captures diagonally). You never capture your own pieces.'], pieces: { c3: 'B', f6: 'r', e5: 'P' }, fleches: [{ from: 'c3', to: 'e5' }] },
      ],
      memo: [['Prendre = aller sur la case d’une pièce adverse.', 'Capture = move onto an enemy piece’s square.'], ['Chaque pièce prend comme elle bouge (le pion en biais).', 'Each piece captures the way it moves (the pawn diagonally).'], ['On ne prend jamais ses propres pièces.', 'You never capture your own pieces.']],
      exercices: (rng) => R(6, (i) => exPrendre(rng, i < 2 ? ['r', 'b'] : i < 4 ? ['q', 'n', 'k'] : ['p', 'r', 'b', 'q', 'n'])),
    },
    {
      id: 'promotion', titre: ['La promotion', 'Promotion'], sous: ['Le pion devient une dame', 'The pawn becomes a queen'],
      explication: [
        { texte: ['Quand un pion arrive tout au bout de l’échiquier, il se transforme : en dame, en tour, en fou ou en cavalier. Presque toujours, on choisit la dame.', 'When a pawn reaches the far end of the board, it turns into a queen, rook, bishop or knight. Almost always, you choose the queen.'], fen: '8/4P3/8/8/8/k7/8/4K3 w - - 0 1', fleches: [{ from: 'e7', to: 'e8' }] },
      ],
      memo: [['Un pion qui arrive au bout se transforme.', 'A pawn that reaches the end is transformed.'], ['Dame, tour, fou ou cavalier : à toi de choisir.', 'Queen, rook, bishop or knight: your choice.'], ['On choisit presque toujours la dame.', 'You almost always choose the queen.']],
      exercices: (rng) => [...R(3, () => exPromotion(rng)), exChoix(['En quoi un pion peut-il se transformer ?', 'What can a pawn turn into?'], [['En roi', 'A king'], ['En dame, tour, fou ou cavalier', 'A queen, rook, bishop or knight'], ['En rien', 'Nothing']], 1), exChoix(['Quelle pièce choisit-on presque toujours ?', 'Which piece do you almost always choose?'], [['La dame', 'The queen'], ['Le cavalier', 'The knight']], 0)],
    },
    {
      id: 'roque', titre: ['Le roque', 'Castling'], sous: ['Le roi se met à l’abri', 'The king gets to safety'],
      explication: [
        { texte: ['Le roque met ton roi à l’abri : le roi fait deux pas vers une tour, et la tour saute de l’autre côté du roi. C’est le seul coup où deux pièces bougent.', 'Castling puts your king in safety: the king takes two steps towards a rook, and the rook jumps to the other side of the king. It is the only move where two pieces move.'], fen: '4k3/8/8/8/8/8/5PPP/4K2R w K - 0 1', fleches: [{ from: 'e1', to: 'g1' }, { from: 'h1', to: 'f1' }] },
        { texte: ['Pour roquer : ni le roi ni la tour n’ont encore bougé, rien entre eux, et ton roi n’est pas en échec, ne passe pas par une case attaquée et n’y arrive pas.', 'To castle: neither the king nor the rook has moved yet, nothing between them, and your king is not in check, does not pass through an attacked square and does not land on one.'], fen: 'r3k3/8/8/8/8/8/PPP5/R3K3 w Q - 0 1', fleches: [{ from: 'e1', to: 'c1' }, { from: 'a1', to: 'd1' }] },
        { texte: ['Pour roquer sur l’appli, touche ton roi puis la case à deux pas de lui.', 'To castle in the app, tap your king, then the square two steps away.'], fen: '4k3/8/8/8/8/8/5PPP/4K2R w K - 0 1', points: ['g1'] },
      ],
      memo: [['Le roi fait 2 pas vers la tour, la tour passe de l’autre côté.', 'The king takes 2 steps towards the rook, the rook goes to his other side.'], ['Roi et tour n’ont jamais bougé, rien entre eux.', 'King and rook have never moved, nothing between them.'], ['Pas en échec, pas de case attaquée sur le chemin.', 'Not in check, no attacked square on the way.']],
      exercices: (rng) => [...R(3, () => exRoque(rng)), ...R(3, () => exRoqueQuestion(rng))],
    },
    {
      id: 'passant', titre: ['La prise en passant', 'En passant'], sous: ['Une prise spéciale du pion', 'A special pawn capture'],
      explication: [
        { texte: ['Un pion adverse vient d’avancer de deux cases et s’arrête juste à côté du tien : ton pion peut le prendre comme s’il n’avait avancé que d’une case.', 'An enemy pawn has just moved two squares and stops right next to yours: your pawn can capture it as if it had moved only one square.'], fen: '1k6/8/8/3pP3/8/8/8/6K1 w - d6 0 1', fleches: [{ from: 'e5', to: 'd6' }] },
        { texte: ['Attention : c’est seulement juste après ce double pas. Au coup suivant, c’est trop tard.', 'Careful: only right after that double step. One move later, it’s too late.'], fen: '1k6/8/8/3pP3/8/8/8/6K1 w - d6 0 1' },
      ],
      memo: [['Le pion adverse vient de faire un double pas, à côté du tien.', 'The enemy pawn has just made a double step, next to yours.'], ['Tu le prends en allant derrière lui, en biais.', 'You capture by moving behind it, diagonally.'], ['Seulement tout de suite, sinon c’est trop tard.', 'Only straight away, otherwise it’s too late.']],
      exercices: (rng) => [...R(4, () => exPassant(rng)), exChoix(['Quand peut-on prendre en passant ?', 'When can you capture en passant?'], [['Quand on veut', 'Whenever you like'], ['Juste après le double pas du pion adverse', 'Right after the enemy pawn’s double step']], 1)],
    },
    {
      id: 'valeur', titre: ['Ce que vaut chaque pièce', 'What each piece is worth'], sous: ['Pion 1, cavalier et fou 3, tour 5, dame 9', 'Pawn 1, knight and bishop 3, rook 5, queen 9'],
      explication: [
        { texte: ['On compte les pièces en points : pion 1, cavalier 3, fou 3, tour 5, dame 9. Le roi n’a pas de prix : on ne peut pas le perdre.', 'Pieces are counted in points: pawn 1, knight 3, bishop 3, rook 5, queen 9. The king is priceless: you can’t lose him.'], fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1' },
        { texte: ['Quand tu peux prendre deux pièces, prends en général celle qui vaut le plus.', 'When you can capture two pieces, usually take the one worth more.'], pieces: { d4: 'Q', d7: 'r', g4: 'p' }, fleches: [{ from: 'd4', to: 'd7' }] },
      ],
      memo: [['Pion 1, cavalier 3, fou 3, tour 5, dame 9.', 'Pawn 1, knight 3, bishop 3, rook 5, queen 9.'], ['Le roi n’a pas de prix.', 'The king is priceless.'], ['Entre deux prises, choisis celle qui vaut le plus.', 'Between two captures, choose the one worth more.']],
      exercices: (rng) => {
        const paires = rng.shuffle([['n', 'r'], ['b', 'q'], ['p', 'n'], ['r', 'q'], ['p', 'b'], ['r', 'b']]).slice(0, 3);
        const nom = (t) => [nomPiece(t, 'fr').replace(/^l[ae] |^l’/, ''), nomPiece(t, 'en').replace(/^the /, '')];
        const cap = ([fr, en]) => [fr[0].toUpperCase() + fr.slice(1), en[0].toUpperCase() + en.slice(1)];
        return [...paires.map(([a, b]) => { const ordre = rng() < 0.5 ? [a, b] : [b, a]; return exChoix(['Quelle pièce vaut le plus ?', 'Which piece is worth more?'], ordre.map((t) => cap(nom(t))), VALEURS[ordre[0]] > VALEURS[ordre[1]] ? 0 : 1); }), ...R(4, () => exMieux(rng))];
      },
    },
  ],
};

export const coursDe = (monde, id) => (COURS[monde] || []).find((c) => c.id === id) || null;

// Liste d'exercices d'un cours (graine : cours + essai), sans exercice manquant.
export function exercicesDe(monde, id, graine = 0) {
  const c = coursDe(monde, id);
  return c ? c.exercices(hasard(`${id}:${graine}`)).filter(Boolean) : [];
}

// Examen de fin de monde : 20 exercices mélangés, au moins 2 par cours (sans l'échiquier si besoin), sans indice.
export const EXAMEN_TAILLE = 20;
export const EXAMEN_SEUIL = 0.8;
export function examenDe(monde, graine = 0) {
  const rng = hasard(`examen:${monde}:${graine}`);
  const cours = COURS[monde] || [];
  const tous = cours.map((c) => rng.shuffle(c.exercices(hasard(`${c.id}:x${graine}`)).filter(Boolean)));
  const liste = [];
  for (let tour = 0; liste.length < EXAMEN_TAILLE && tour < 12; tour++) for (const l of tous) if (l[tour] && liste.length < EXAMEN_TAILLE) liste.push(l[tour]);
  return rng.shuffle(liste);
}
export const examenReussi = (bons, total = EXAMEN_TAILLE) => total > 0 && bons / total >= EXAMEN_SEUIL;

// ---------- Étoiles et révisions (conseillées, jamais bloquantes) ----------
export const etoilesDe = (fautes) => (fautes <= 1 ? 3 : fautes <= 3 ? 2 : 1);
export const INTERVALLES = { 1: 1, 2: 3, 3: 7 }; // jours avant la révision conseillée
export const MAITRISE = 2; // révisions réussies (jours différents) pour « maîtrisé »

export const jourLocal = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export function plusJours(date, n) {
  const [y, m, d] = date.split('-').map(Number);
  return jourLocal(new Date(y, m - 1, d + n));
}

export const vide = () => ({ actif: false, cours: {}, examens: {}, fini: false });
export function lire(store = globalThis.localStorage) {
  try { const d = JSON.parse(store?.getItem(KEY) || 'null'); return d && typeof d === 'object' ? { ...vide(), ...d, cours: d.cours || {}, examens: d.examens || {} } : vide(); } catch { return vide(); }
}
export function ecrire(d, store = globalThis.localStorage) { try { store?.setItem(KEY, JSON.stringify(d)); } catch { /* stockage bloqué */ } return d; }

const cleCours = (monde, id) => `${monde}:${id}`;
export const etatCours = (d, monde, id) => d.cours[cleCours(monde, id)] || null;

// Cours terminé : meilleure note gardée, révision conseillée selon les étoiles de CETTE fois.
export function finirCours(d, monde, id, fautes, date = jourLocal()) {
  const k = cleCours(monde, id);
  const avant = d.cours[k];
  const etoiles = etoilesDe(fautes);
  const c = { ...(avant || { reussites: 0 }), etoiles: Math.max(etoiles, avant?.etoiles || 0), fait: avant?.fait || date, prochaine: plusJours(date, INTERVALLES[etoiles]) };
  return { d: { ...d, cours: { ...d.cours, [k]: c } }, etoiles };
}

// Un cours est ouvert si c'est le premier du monde ou si le précédent est fait.
export function coursOuvert(d, monde, index) {
  if (index === 0) return mondeOuvert(d, monde);
  const prec = (COURS[monde] || [])[index - 1];
  return !!(prec && etatCours(d, monde, prec.id));
}
export const coursFaits = (d, monde) => (COURS[monde] || []).filter((c) => etatCours(d, monde, c.id)).length;
export const tousFaits = (d, monde) => (COURS[monde] || []).length > 0 && coursFaits(d, monde) === COURS[monde].length;
export const mondeFini = (d, monde) => !!d.examens[monde];
export const mondesFinis = (d) => MONDES.filter((m) => mondeFini(d, m.n)).length;
export const mondeOuvert = (d, monde) => monde === 1 || mondeFini(d, monde - 1);
export const disponible = (monde) => (COURS[monde] || []).length > 0;
export const estMaitrise = (c) => (c?.reussites || 0) >= MAITRISE;

// Cours à revoir aujourd'hui (révision conseillée arrivée).
export function aRevoir(d, date = jourLocal()) {
  const out = [];
  for (const m of MONDES) for (const c of COURS[m.n] || []) {
    const e = etatCours(d, m.n, c.id);
    if (e && !estMaitrise(e) && e.prochaine && e.prochaine <= date && e.revu !== date) out.push({ monde: m.n, id: c.id });
  }
  return out;
}
// Les 5 exercices de la révision du jour, tirés des cours à revoir (chacun gardé avec son cours).
export function revisionDuJour(d, date = jourLocal(), taille = 5) {
  const liste = aRevoir(d, date);
  if (!liste.length) return [];
  const rng = hasard(`revision:${date}`);
  const out = [];
  const paquets = liste.map((x) => rng.shuffle(exercicesDe(x.monde, x.id, `r${date}`)));
  for (let i = 0; out.length < taille && i < 12; i++) paquets.forEach((p, j) => { if (p[i] && out.length < taille) out.push({ ...p[i], cours: liste[j] }); });
  return out;
}
// Résultat de la révision : un cours sans faute avance (intervalle doublé, +1 réussite) ; sinon il revient demain.
export function noterRevision(d, resultats, date = jourLocal()) {
  const parCours = {};
  for (const r of resultats) { const k = cleCours(r.cours.monde, r.cours.id); parCours[k] ??= { ok: 0, ko: 0 }; parCours[k][r.ok ? 'ok' : 'ko']++; }
  const cours = { ...d.cours };
  for (const [k, n] of Object.entries(parCours)) {
    const c = cours[k]; if (!c) continue;
    const reussi = n.ko === 0;
    const ecart = c.intervalle || INTERVALLES[c.etoiles] || 1;
    cours[k] = reussi
      ? { ...c, reussites: (c.reussites || 0) + 1, intervalle: ecart * 2, prochaine: plusJours(date, ecart * 2), revu: date }
      : { ...c, intervalle: 1, prochaine: plusJours(date, 1), revu: date };
  }
  return { ...d, cours };
}

// Examen : les exercices réussis (≥ 80 %) ouvrent l'épreuve pratique ; épreuve gagnée = monde fini.
export function noterExamenExercices(d, monde, bons, total = EXAMEN_TAILLE) {
  const ok = examenReussi(bons, total);
  return { ...d, examensExos: { ...(d.examensExos || {}), [monde]: ok || !!d.examensExos?.[monde] } };
}
export const exercicesExamenOk = (d, monde) => !!d.examensExos?.[monde];
export function finirMonde(d, monde) {
  const examens = { ...d.examens, [monde]: true };
  const fini = MONDES.every((m) => examens[m.n]);
  return { ...d, examens, fini };
}

// ---------- Épreuve du monde 1 : la bataille de pions ----------
// Chaque camp n'a que ses 8 pions ; le premier pion arrivé au bout gagne (ou l'adversaire n'a plus de coup / de pion).
// L'adversaire est très simple (pas un moteur d'échecs) : il promeut s'il peut, prend s'il peut, sinon avance
// un pion qui ne se fait pas prendre ; règles par chess.js.
export const BATAILLE_FEN = '8/pppppppp/8/8/8/8/PPPPPPPP/8 w - - 0 1';
export function issueBataille(fen) {
  const c = partie(fen);
  const rows = c.board();
  if (rows[0].some((p) => p?.color === 'w')) return 'v';
  if (rows[7].some((p) => p?.color === 'b')) return 'd';
  const pions = (col) => rows.flat().filter((p) => p && p.color === col).length;
  if (!pions('b')) return 'v';
  if (!pions('w')) return 'd';
  if (!c.moves().length) return 'n'; // plus personne ne peut avancer
  return null;
}
export function coupBataille(fen, rng = Math.random) {
  const c = partie(fen);
  const coups = c.moves({ verbose: true });
  if (!coups.length) return null;
  const promo = coups.filter((m) => m.to[1] === '1');
  if (promo.length) return promo[0];
  const prises = coups.filter((m) => m.captured);
  if (prises.length) return prises[Math.floor(rng() * prises.length)];
  const sur = coups.filter((m) => {
    const x = partie(fen); x.move({ from: m.from, to: m.to, promotion: 'q' });
    return !x.moves({ verbose: true }).some((r) => r.captured && r.to === m.to);
  });
  const liste = sur.length ? sur : coups;
  return liste[Math.floor(rng() * liste.length)];
}
