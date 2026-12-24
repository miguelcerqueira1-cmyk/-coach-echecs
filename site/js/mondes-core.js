// « Apprendre à jouer » : parcours en 5 mondes pour qui ne connaît pas les règles (maquette validée le 2026-12-19,
// https://claude.ai/artifact/9GDJhvDM7SY7gdrXhxkWQo). Gratuit en entier, même texte pour tous (adultes et enfants),
// aucun chiffre de niveau : le pion monte d'une rangée par monde fini, jusqu'à la promotion en Dame.
// Logique pure (testée) : contenu des cours, exercices tirés au hasard (graine), étoiles, révisions conseillées
// (jamais bloquantes), examen de fin de monde. Toutes les règles (coups permis, prises, roque, prise en passant,
// promotion) sont calculées par chess.js : rien n'est écrit à la main.
import { Chess } from '../vendor/chess.js';
import { MATS_EN_1 } from './mondes-mats.js';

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

function exEtoiles(rng, type, { nb = 2, bloqueurs = 0, ecart = 3 } = {}) {
  for (let essai = 0; essai < 50; essai++) {
    const from = rng.pick(TOUTES);
    const libres = TOUTES.filter((s) => s !== from && (type !== 'b' || couleurCase(s) === couleurCase(from)));
    const etoiles = rng.shuffle(libres).slice(0, nb);
    const pieces = { [from]: type.toUpperCase() };
    for (const s of rng.shuffle(libres.filter((x) => !etoiles.includes(x) && MILIEU.includes(x))).slice(0, bloqueurs)) pieces[s] = 'P';
    const fen = fenDe(pieces);
    const opt = optimumEtoiles(fen, from, etoiles);
    if (opt >= nb && opt <= nb + ecart && opt !== Infinity) return { type: 'etoiles', piece: type, fen, from, etoiles, optimum: opt };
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
    // Les deux pièces noires ne doivent pas se protéger entre elles (audit 24 déc.) : sinon « la plus chère » n'est pas la bonne.
    if (prises.some((m) => { const c = partie(fen); c.move(m); return c.moves({ verbose: true }).some((x) => x.to === m.to); })) continue;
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
// Pion (retour du testeur, 20 déc. : trop dur, et « en biais » pas clair) : positions simples autour du pion,
// une pièce noire en biais (qu'il peut prendre) ou une pièce juste devant (qui le bloque), jamais de pièges lointains.
function piecesPion(rng, from) {
  const f = FILES.indexOf(from[0]);
  const r = Number(from[1]);
  const pieces = { [from]: 'P' };
  const diag = [f - 1, f + 1].filter((x) => x >= 0 && x < 8).map((x) => `${FILES[x]}${r + 1}`);
  const cas = rng.int(4); // 0 : rien · 1 : une pièce noire en biais · 2 : une pièce juste devant · 3 : les deux
  if (cas === 1 || cas === 3) pieces[rng.pick(diag)] = rng.pick(['p', 'n', 'b']);
  if (cas === 2 || cas === 3) pieces[`${from[0]}${r + 1}`] = rng.pick(['p', 'n', 'P']);
  if (rng() < 0.5) { const autre = diag.find((x) => !pieces[x]); if (autre) pieces[autre] = 'P'; } // une pièce à moi en biais : pas de prise
  return pieces;
}
function exPion(rng, quoi) {
  for (let essai = 0; essai < 50; essai++) {
    const from = rng.pick(['b2', 'c2', 'd2', 'e2', 'f2', 'g2', 'c3', 'd3', 'e3', 'f3', 'd4', 'e4']);
    const pieces = piecesPion(rng, from);
    const fen = fenDe(pieces);
    const dest = destinations(fen, from);
    if (quoi === 'toutes') { if (dest.length >= 1) return { type: 'toutes', piece: 'p', fen, from, cases: dest }; continue; }
    const f = FILES.indexOf(from[0]);
    const r = Number(from[1]);
    const proches = TOUTES.filter((s) => s !== from && Math.abs(FILES.indexOf(s[0]) - f) <= 1 && Number(s[1]) - r >= -1 && Number(s[1]) - r <= 2 && !pieces[s]?.match(/[A-Z]/));
    const oui = rng() < 0.5;
    const liste = proches.filter((s) => dest.includes(s) === oui);
    if (liste.length) return { type: 'ouinon', piece: 'p', fen, from, cible: rng.pick(liste), reponse: oui };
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

// Animation des cours du monde 1 : quelques cases à montrer, une par direction (la plus loin), 4 au plus ;
// le cavalier et le pion montrent toutes leurs cases.
export function casesDemo(de, points, max = 4) {
  const f0 = FILES.indexOf(de[0]);
  const r0 = Number(de[1]);
  const dirs = new Map();
  for (const sq of points) {
    const df = FILES.indexOf(sq[0]) - f0;
    const dr = Number(sq[1]) - r0;
    const k = `${Math.sign(df)},${Math.sign(dr)}`;
    const d = Math.max(Math.abs(df), Math.abs(dr));
    const pris = dirs.get(k);
    if (!pris || d > pris.d) dirs.set(k, { sq, d });
  }
  const cav = points.every((sq) => { const a = Math.abs(FILES.indexOf(sq[0]) - f0); const b = Math.abs(Number(sq[1]) - r0); return a + b === 3 && a && b; });
  if (cav || points.length <= 2) return [...points];
  const liste = [...dirs.values()].map((x) => x.sq);
  // 4 au plus, en alternant tout droit et en diagonale (la dame et le roi montrent les deux)
  const droit = liste.filter((sq) => sq[0] === de[0] || sq[1] === de[1]);
  const diag = liste.filter((sq) => !droit.includes(sq));
  const ordre = [];
  for (let i = 0; ordre.length < liste.length; i++) { if (droit[i]) ordre.push(droit[i]); if (diag[i]) ordre.push(diag[i]); }
  return ordre.slice(0, max);
}

// ---------- Monde 1 : les cours ----------
// Explication : 2 ou 3 écrans { texte [fr, en], pieces (position), points (cases montrées), fleches }.
// memo : 3 phrases à retenir. exercices(rng) : la liste (≈ 12) tirée au hasard, différente à chaque fois.
const R = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).filter(Boolean);
const montrer = (fen, from) => destinations(fen, from);

const DEPART = new Chess().fen();
export const COURS = {
  1: [
    {
      id: 'echiquier', titre: ['L’échiquier', 'The board'], sous: ['Lignes, colonnes, cases', 'Rows, columns, squares'],
      explication: [
        { texte: ['L’échiquier a 64 cases, claires et foncées. On le pose toujours avec une case claire en bas à droite.', 'The board has 64 squares, light and dark. It always goes with a light square in the bottom right corner.'], pieces: {} },
        { texte: ['Chaque colonne a une lettre (de a à h) et chaque rangée un chiffre (de 1 à 8). Une case, c’est sa lettre puis son chiffre : ici, la case e4.', 'Each column has a letter (a to h) and each row a number (1 to 8). A square is its letter then its number: here, square e4.'], pieces: {}, points: ['e4'] },
        { texte: ['Les Blancs commencent en bas (rangées 1 et 2), les Noirs en haut (rangées 7 et 8). Tu joues tantôt les Blancs, tantôt les Noirs. Quand tu joues les Noirs, l’échiquier se retourne : tes pièces sont toujours en bas, en face de toi. Et les Blancs jouent toujours le premier coup.', 'White starts at the bottom (rows 1 and 2), Black at the top (rows 7 and 8). Most of the time you play White. When you play Black, the board turns round: your pieces are always at the bottom, facing you. And White always makes the first move.'], fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1' },
      ],
      memo: [['64 cases : 8 colonnes (a à h) et 8 rangées (1 à 8).', '64 squares: 8 columns (a to h) and 8 rows (1 to 8).'], ['Une case = une lettre puis un chiffre, comme e4.', 'A square = a letter then a number, like e4.'], ['Les Blancs commencent la partie.', 'White starts the game.']],
      exercices: (rng) => [...R(4, () => exCase(rng)), exChoix(['Combien de cases a l’échiquier ?', 'How many squares does the board have?'], [['32', '32'], ['64', '64'], ['100', '100']], 1), exChoix(['Qui joue le premier coup ?', 'Who makes the first move?'], [['Les Blancs', 'White'], ['Les Noirs', 'Black']], 0)],
    },
    {
      id: 'tour', titre: ['La tour', 'The rook'], sous: ['Tout droit, aussi loin qu’elle veut', 'Straight lines, as far as it likes'],
      explication: [
        { texte: ['La tour avance tout droit : en haut, en bas, à gauche ou à droite, d’autant de cases qu’elle veut. Les points montrent où elle peut aller.', 'The rook moves in straight lines: up, down, left or right, as many squares as it likes. The dots show where it can go.'], pieces: { d4: 'R' }, points: montrer(fenDe({ d4: 'R' }), 'd4') },
        { texte: ['Elle ne saute jamais par-dessus une pièce : une pièce sur son chemin l’arrête.', 'It never jumps over a piece: a piece in its way stops it.'], pieces: { d4: 'R', d6: 'P', f4: 'P' }, points: montrer(fenDe({ d4: 'R', d6: 'P', f4: 'P' }), 'd4') },
        { texte: ['Une pièce noire sur son chemin ? La tour peut la prendre : elle se pose à sa place. Cette case compte donc aussi parmi celles où elle peut aller (mais elle ne va pas plus loin).', 'A black piece in its way? The rook can capture it: it lands in its place. So that square also counts as one it can go to (but it goes no further).'], pieces: { d4: 'R', d7: 'p' }, points: montrer(fenDe({ d4: 'R', d7: 'p' }), 'd4') },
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
      id: 'dame', titre: ['La dame', 'The queen'], sous: ['Tout droit et en diagonale', 'Straight and diagonally'],
      explication: [
        { texte: ['La dame bouge comme une tour ET comme un fou : tout droit ou en diagonale, aussi loin qu’elle veut. C’est la pièce la plus forte.', 'The queen moves like a rook AND a bishop: straight or diagonally, as far as she likes. She is the strongest piece.'], pieces: { d4: 'Q' }, points: montrer(fenDe({ d4: 'Q' }), 'd4') },
        { texte: ['Elle non plus ne saute pas par-dessus les pièces.', 'She does not jump over pieces either.'], pieces: { d4: 'Q', d6: 'P', f6: 'P' }, points: montrer(fenDe({ d4: 'Q', d6: 'P', f6: 'P' }), 'd4') },
      ],
      memo: [['La dame peut faire tous les déplacements de la tour et tous ceux du fou.', 'The queen can make every move of the rook and every move of the bishop.'], ['Tout droit ou en diagonale, aussi loin qu’elle veut.', 'Straight or diagonally, as far as she likes.'], ['C’est la pièce la plus forte : ne la perds pas !', 'She is the strongest piece: don’t lose her!']],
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
        { texte: ['Le cavalier saute en « L » : deux cases tout droit puis une sur le côté, ou une case tout droit puis deux sur le côté.', 'The knight jumps in an “L”: two squares straight then one to the side, or one square straight then two to the side.'], pieces: { d4: 'N' }, points: montrer(fenDe({ d4: 'N' }), 'd4') },
        { texte: ['C’est la seule pièce qui peut sauter par-dessus les autres.', 'It is the only piece that can jump over others.'], pieces: { d4: 'N', c4: 'P', d5: 'P', e4: 'P', d3: 'P', c5: 'P', e5: 'P', c3: 'P', e3: 'P' }, points: montrer(fenDe({ d4: 'N', c4: 'P', d5: 'P', e4: 'P', d3: 'P', c5: 'P', e5: 'P', c3: 'P', e3: 'P' }), 'd4') },
        { texte: ['Au bord, il a beaucoup moins de cases : un cavalier est plus fort au centre.', 'On the edge, he has far fewer squares: a knight is stronger in the centre.'], pieces: { a1: 'N' }, points: montrer(fenDe({ a1: 'N' }), 'a1') },
      ],
      memo: [['Le cavalier saute en L : 2 cases + 1 sur le côté, ou 1 case + 2 sur le côté.', 'The knight jumps in an L: 2 squares + 1 to the side, or 1 square + 2 to the side.'], ['Il peut sauter par-dessus les pièces.', 'He can jump over pieces.'], ['Il est plus fort au centre qu’au bord.', 'He is stronger in the centre than on the edge.']],
      // Retour du testeur (20 déc.) : étoiles proches (1 ou 2, chemin court), pas de pions qui gênent.
      exercices: (rng) => [...R(3, (i) => exEtoiles(rng, 'n', { nb: i ? 2 : 1, ecart: 1 })), exToutes(rng, 'n'), ...R(2, () => exOuiNon(rng, 'n'))],
    },
    {
      id: 'pion', titre: ['Le pion', 'The pawn'], sous: ['Avancer, prendre en biais', 'Forward, capture diagonally'],
      explication: [
        { texte: ['Le pion avance tout droit d’une case, jamais en arrière. Depuis sa case de départ, il peut avancer de deux cases.', 'The pawn moves straight ahead one square, never backwards. From its starting square, it may move two squares.'], pieces: { e2: 'P' }, points: montrer(fenDe({ e2: 'P' }), 'e2') },
        { texte: ['Une pièce juste devant lui le bloque : il ne peut pas prendre tout droit.', 'A piece right in front of it blocks it: it cannot capture straight ahead.'], pieces: { d4: 'P', d5: 'p' } },
        { texte: ['Il ne va en biais (une case en diagonale vers l’avant) QUE pour prendre une pièce adverse. S’il n’y a rien à prendre, il ne peut pas y aller.', 'It only goes diagonally (one square forward on the diagonal) to capture an enemy piece. If there is nothing to capture, it can’t go there.'], pieces: { d4: 'P', c5: 'p', e5: 'n', d5: 'p' }, points: montrer(fenDe({ d4: 'P', c5: 'p', e5: 'n', d5: 'p' }), 'd4') },
      ],
      memo: [['Le pion avance d’une case (deux au premier coup).', 'The pawn moves one square (two on its first move).'], ['Il ne recule jamais.', 'It never moves backwards.'], ['En biais, seulement pour prendre.', 'Diagonally, only to capture.']],
      exercices: (rng) => [...R(2, () => exPion(rng, 'ouinon')), ...R(2, () => exPion(rng, 'toutes')), ...R(2, () => exPrendre(rng, ['p']))],
    },
    {
      id: 'installer', titre: ['Installer les pièces', 'Setting up the pieces'], sous: ['La position de départ', 'The starting position'],
      explication: [
        { texte: ['Tu connais toutes les pièces : installons-les. Au départ, chaque camp a 16 pièces : 8 pions, 2 tours, 2 cavaliers, 2 fous, 1 dame et 1 roi.', 'You know all the pieces: let’s set them up. At the start, each side has 16 pieces: 8 pawns, 2 rooks, 2 knights, 2 bishops, 1 queen and 1 king.'], fen: DEPART },
        { texte: ['Sur la rangée du fond, des coins vers le milieu : la tour dans le coin, puis le cavalier, puis le fou. Pareil des deux côtés.', 'On the back row, from the corners to the middle: the rook in the corner, then the knight, then the bishop. The same on both sides.'], fen: DEPART, points: ['a1', 'b1', 'c1', 'f1', 'g1', 'h1'] },
        { texte: ['Au milieu, la dame et le roi. La dame se pose sur sa couleur : la dame blanche sur la case claire (d1), la dame noire sur la case foncée (d8). Le roi prend la case d’à côté (e1 et e8).', 'In the middle, the queen and the king. The queen goes on her own colour: the white queen on the light square (d1), the black queen on the dark square (d8). The king takes the square next to her (e1 and e8).'], fen: DEPART, points: ['d1', 'd8', 'e1', 'e8'] },
        { texte: ['Les 8 pions se mettent devant : sur la 2e rangée pour les Blancs, la 7e pour les Noirs. Et souviens-toi : une case claire en bas à droite.', 'The 8 pawns go in front: on the 2nd row for White, the 7th for Black. And remember: a light square in the bottom right corner.'], fen: DEPART, points: ['h1'] },
      ],
      memo: [['Tour dans le coin, puis cavalier, puis fou.', 'Rook in the corner, then knight, then bishop.'], ['La dame sur sa couleur, le roi à côté.', 'The queen on her own colour, the king next to her.'], ['Les pions devant, une case claire en bas à droite.', 'Pawns in front, a light square in the bottom right.']],
      exercices: (rng) => {
        const pieceDe = { a1: 'r', h1: 'r', b1: 'n', g1: 'n', c1: 'b', f1: 'b', d1: 'q', e1: 'k', a8: 'r', h8: 'r', b8: 'n', g8: 'n', c8: 'b', f8: 'b', d8: 'q', e8: 'k' };
        const nom = (t) => [nomPiece(t, 'fr').replace(/^l[ae] |^l’/, ''), nomPiece(t, 'en').replace(/^the /, '')];
        const cap = ([fr, en]) => [fr[0].toUpperCase() + fr.slice(1), en[0].toUpperCase() + en.slice(1)];
        const cases = rng.shuffle(Object.keys(pieceDe)).filter((sq, i, l) => l.findIndex((x) => pieceDe[x] === pieceDe[sq]) === i).slice(0, 4);
        return [
          ...cases.map((sq) => {
            const bonne = pieceDe[sq];
            const autres = rng.shuffle(['r', 'n', 'b', 'q', 'k'].filter((t) => t !== bonne)).slice(0, 2);
            const opts = rng.shuffle([bonne, ...autres]);
            const c = new Chess(DEPART);
            c.remove(sq); // la case est vidée : il faut se souvenir de la pièce qui y va
            return exChoix(['Au départ, quelle pièce va sur la case vide entourée ?', 'At the start, which piece goes on the empty circled square?'], opts.map((t) => cap(nom(t))), opts.indexOf(bonne), { fen: c.fen(), cible: sq });
          }),
          exChoix(['La dame blanche commence sur une case…', 'The white queen starts on a…'], [['Claire', 'Light square'], ['Foncée', 'Dark square']], 0),
          exChoix(['Combien de pions a chaque camp au départ ?', 'How many pawns does each side have at the start?'], [['6', '6'], ['8', '8'], ['16', '16']], 1),
        ];
      },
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


// ---------- Monde 2 : le roi (échec, mat, pat, nulle) ----------
// Positions tirées au hasard puis gardées seulement si chess.js confirme ce qu'on demande.
const vraie = (fen) => { try { return new Chess(fen); } catch { return null; } };
const voisins = (a, b) => Math.abs(FILES.indexOf(a[0]) - FILES.indexOf(b[0])) <= 1 && Math.abs(a[1] - b[1]) <= 1;
// Position avec les deux rois (pas collés) + des pièces ; pions jamais sur la 1re / 8e rangée ; null si chess.js refuse.
function avecRois(rng, autres, { trait = 'w', rk = null } = {}) {
  const k = rng.pick(TOUTES);
  const pieces = { [k]: 'K' };
  const kn = rk || rng.pick(TOUTES.filter((x) => x !== k && !voisins(x, k)));
  if (pieces[kn] || voisins(kn, k)) return null;
  pieces[kn] = 'k';
  for (const t of autres) {
    const libres = (/[pP]/.test(t) ? MILIEU : TOUTES).filter((x) => !pieces[x]);
    pieces[rng.pick(libres)] = t;
  }
  const fen = fenDe(pieces).replace(' w ', ` ${trait} `);
  const c = vraie(fen);
  if (!c) return null;
  // Le camp qui ne joue pas ne doit pas être en échec (position impossible).
  const autre = vraie(fen.replace(` ${trait} `, ` ${trait === 'w' ? 'b' : 'w'} `));
  if (!autre || autre.inCheck()) return null;
  return { c, fen, pieces, k, kn };
}

// « Ton roi est-il en échec ? » (oui / non, réponse de chess.js).
function exEnEchec(rng) {
  const veut = rng() < 0.5;
  for (let i = 0; i < 200; i++) {
    const p = avecRois(rng, [rng.pick(['r', 'b', 'q', 'n']), ...(rng() < 0.5 ? ['p'] : [])]);
    if (!p || p.c.inCheck() !== veut) continue;
    return { type: 'choix', fen: p.fen, question: ['Le roi blanc est-il en échec ?', 'Is the white king in check?'], options: [['Oui', 'Yes'], ['Non', 'No']], bonne: veut ? 0 : 1 , sansEchec: true };
  }
  return null;
}
// Coup demandé, contrôlé par chess.js : special = 'echec' | 'fuite' | 'prise' | 'parade' | 'mat'.
export function coupConvient(special, fen, mv) {
  const apres = new Chess(fen); apres.move({ from: mv.from, to: mv.to, promotion: mv.promotion || 'q' });
  if (special === 'echec') return apres.inCheck();
  if (special === 'mat') return apres.isCheckmate();
  if (special === 'fuite') return mv.piece === 'k' && !mv.captured;
  if (special === 'prise') return !!mv.captured;
  if (special === 'parade') return mv.piece !== 'k' && !mv.captured;
  if (special === 'sortir') return true; // tout coup permis sort de l'échec (chess.js refuse les autres)
  if (special === 'abri') return gainCoup(fen, mv) >= 0;
  if (special === 'gratuite') return !!mv.captured && gainCoup(fen, mv) >= 2;
  // Parer le mat du berger sans bouger le roi (3…Re7 n'est pas une parade, audit 24 déc.) ni donner de matériel.
  if (special === 'parer') return mv.piece !== 'k' && bilanPrises(new Chess(apres.fen())) - bilanBrut(apres) <= 0 && !apres._moves({ legal: true }).some((m) => { apres._makeMove(m); const mat = apres.isCheckmate(); apres._undoMove(); return mat; });
  // Un cavalier ou un fou sort de sa case de départ, pas vers le bord (colonnes a et h), sans être perdu.
  if (special === 'developpe') return ['n', 'b'].includes(mv.piece) && ['b1', 'c1', 'f1', 'g1'].includes(mv.from) && !'ah'.includes(mv.to[0]) && gainCoup(fen, mv) >= 0;
  if (special === 'fourchette') return !pendues(apres.fen(), 'w').includes(mv.to) && cibles(apres, mv.to).length >= 2;
  if (special === 'cloue') { const sq = !apres.inCheck() && !pendues(apres.fen(), 'w').includes(mv.to) && clouage(apres, mv.to); return !!sq && apres.get(sq).type !== 'p'; }
  return false;
}
const bonsCoups = (special, fen) => new Chess(fen).moves({ verbose: true }).filter((m) => coupConvient(special, fen, m));
function exDonneEchec(rng) {
  for (let i = 0; i < 200; i++) {
    const p = avecRois(rng, [rng.pick(['R', 'B', 'Q', 'N'])]);
    if (!p || p.c.inCheck()) continue;
    const bons = bonsCoups('echec', p.fen);
    if (bons.length >= 1 && bons.length <= 4) return { type: 'coup', special: 'echec', fen: p.fen };
  }
  return null;
}
// Sortir de l'échec d'une façon précise (fuite du roi, prise de la pièce qui attaque, pièce mise entre les deux).
function exSortir(rng, facon) {
  for (let i = 0; i < 400; i++) {
    const attaquant = facon === 'parade' ? rng.pick(['r', 'b', 'q']) : rng.pick(['r', 'b', 'q', 'n']);
    const p = avecRois(rng, [attaquant, rng.pick(['R', 'B', 'N', 'Q'])]);
    if (!p || !p.c.inCheck()) continue;
    // Au moins deux des trois façons possibles : il y a un vrai choix.
    const facons = ['fuite', 'prise', 'parade'].filter((f) => bonsCoups(f, p.fen).length);
    if (facon === 'sortir' ? facons.length >= 2 : facons.includes(facon) && facons.length >= 2) return { type: 'coup', special: facon, fen: p.fen };
  }
  return null;
}
// Toutes les cases où le roi peut aller : il ne va jamais sur une case attaquée.
function exToutesRoi(rng) {
  for (let i = 0; i < 200; i++) {
    const p = avecRois(rng, [rng.pick(['r', 'b', 'q', 'n']), rng.pick(['p', 'n', 'b'])]);
    if (!p || p.c.inCheck()) continue;
    const cases = destinations(p.fen, p.k);
    const autour = TOUTES.filter((x) => x !== p.k && voisins(x, p.k) && !p.pieces[x]);
    if (cases.length >= 2 && cases.length < autour.length) return { type: 'toutes', piece: 'k', fen: p.fen, from: p.k, cases };
  }
  return null;
}
// Fin de partie avec le roi noir au trait : 'mat', 'echec' (sans mat), 'pat' ou 'rien'.
function exEtatNoir(rng, veut, options) {
  for (let i = 0; i < 3000; i++) {
    const bord = TOUTES.filter((x) => 'ah'.includes(x[0]) || '18'.includes(x[1]));
    const p = avecRois(rng, rng() < 0.6 ? ['Q'] : ['R', ...(rng() < 0.5 ? ['R'] : [])], { trait: 'b', rk: rng.pick(bord) });
    if (!p) continue;
    const etat = p.c.isCheckmate() ? 'mat' : p.c.isStalemate() ? 'pat' : p.c.inCheck() ? 'echec' : 'rien';
    if (etat !== veut) continue;
    return { type: 'choix', fen: p.fen, noirs: true, question: options.question, options: options.choix.map((x) => x[1]), bonne: options.choix.findIndex((x) => x[0] === veut) };
  }
  return null;
}
const Q_MAT = { question: ['Les Noirs jouent. Leur roi est…', 'Black to move. Their king is…'], choix: [['mat', ['Échec et mat', 'Checkmated']], ['echec', ['En échec, mais il peut s’en sortir', 'In check, but it can escape']], ['rien', ['Pas en échec', 'Not in check']]] };
const Q_PAT = { question: ['Les Noirs jouent. Que se passe-t-il ?', 'Black to move. What is happening?'], choix: [['mat', ['Échec et mat : les Blancs gagnent', 'Checkmate: White wins']], ['pat', ['Pat : partie nulle', 'Stalemate: a draw']], ['rien', ['La partie continue', 'The game goes on']]] };
function exMatEn1(rng) {
  const [id, fen] = rng.pick(MATS_EN_1);
  return { type: 'coup', special: 'mat', fen, source: id };
}
// Mat en 1 avec roi et dame contre roi seul (position tirée au hasard, vérifiée par chess.js).
function exMatDame(rng) {
  for (let i = 0; i < 3000; i++) {
    const bord = TOUTES.filter((x) => 'ah'.includes(x[0]) || '18'.includes(x[1]));
    const p = avecRois(rng, ['Q'], { rk: rng.pick(bord) });
    if (!p || p.c.inCheck()) continue;
    // Retour du testeur (20 déc.) : pour débuter, les deux rois face à face (2 cases entre eux, en ligne) ; le mat se fait sur le bord.
    const df = Math.abs(FILES.indexOf(p.k[0]) - FILES.indexOf(p.kn[0]));
    const dr = Math.abs(p.k[1] - p.kn[1]);
    if (!((df === 0 && dr === 2) || (dr === 0 && df === 2))) continue;
    const mats = bonsCoups('mat', p.fen);
    const surBord = (m) => ('18'.includes(p.kn[1]) && m.to[1] === p.kn[1]) || ('ah'.includes(p.kn[0]) && m.to[0] === p.kn[0]);
    if (mats.length >= 1 && mats.length <= 3 && mats.some(surBord)) return { type: 'coup', special: 'mat', fen: p.fen, aide: 'face' };
  }
  return null;
}
// « Peut-on encore faire mat ? » (matériel insuffisant, chess.js).
function exAssez(rng) {
  const lot = rng.pick([['B'], ['N'], [], ['R'], ['Q'], ['P']]);
  for (let i = 0; i < 100; i++) {
    const p = avecRois(rng, lot);
    if (!p || p.c.inCheck()) continue;
    const peut = !p.c.isInsufficientMaterial();
    return { type: 'choix', fen: p.fen, question: ['Avec ces pièces, les Blancs peuvent-ils encore faire mat ?', 'With these pieces, can White still checkmate?'], options: [['Oui', 'Yes'], ['Non : c’est nulle', 'No: it’s a draw']], bonne: peut ? 0 : 1 };
  }
  return null;
}

COURS[2] = [
  {
    id: 'echec', titre: ['L’échec', 'Check'], sous: ['Le roi est attaqué', 'The king is attacked'],
    explication: [
      { texte: ['Quand une pièce attaque le roi, on dit qu’il est « en échec ». Ici, la tour noire attaque le roi blanc.', 'When a piece attacks the king, we say it is “in check”. Here the black rook attacks the white king.'], fen: '4k3/8/8/8/4r3/8/8/4K3 w - - 0 1', fleches: [{ from: 'e4', to: 'e1' }] },
      { texte: ['Un roi en échec doit s’en sortir TOUT DE SUITE : c’est la règle. On ne laisse jamais son roi en échec.', 'A king in check must get out of it RIGHT AWAY: that’s the rule. You never leave your king in check.'], fen: '4k3/8/8/8/4r3/8/8/4K3 w - - 0 1' },
      { texte: ['Toi aussi, tu peux donner échec : ici, la dame blanche va en a4 et attaque le roi noir.', 'You can give check too: here the white queen goes to a4 and attacks the black king.'], fen: '4k3/8/8/8/8/8/8/Q3K3 w - - 0 1', fleches: [{ from: 'a1', to: 'a4' }, { from: 'a4', to: 'e8', kind: 'threat' }] },
    ],
    memo: [['Échec = le roi est attaqué.', 'Check = the king is attacked.'], ['Il faut s’en sortir tout de suite.', 'You must get out of it straight away.'], ['On ne laisse jamais son roi en échec.', 'You never leave your king in check.']],
    exercices: (rng) => [...R(3, () => exEnEchec(rng)), ...R(3, () => exDonneEchec(rng))],
  },
  {
    id: 'sortir', titre: ['Sortir de l’échec', 'Getting out of check'], sous: ['Trois façons', 'Three ways'],
    explication: [
      { texte: ['Première façon : bouger le roi sur une case où il n’est plus attaqué.', 'First way: move the king to a square where it is no longer attacked.'], fen: '4k3/8/8/8/8/8/8/r3K3 w - - 0 1', fleches: [{ from: 'e1', to: 'e2' }] },
      { texte: ['Deuxième façon : prendre la pièce qui attaque.', 'Second way: capture the attacking piece.'], fen: '4k3/8/8/R7/8/8/8/r3K3 w - - 0 1', fleches: [{ from: 'a5', to: 'a1' }] },
      { texte: ['Troisième façon : mettre une pièce entre ton roi et l’attaquant.', 'Third way: put a piece between your king and the attacker.'], fen: '4k3/8/8/8/8/8/2B5/r3K3 w - - 0 1', fleches: [{ from: 'c2', to: 'd1' }] },
    ],
    memo: [['Fuir : bouger le roi.', 'Flee: move the king.'], ['Prendre la pièce qui attaque.', 'Capture the attacking piece.'], ['Se protéger : mettre une pièce entre les deux.', 'Block: put a piece in between.']],
    // Retour du testeur (20 déc.) : toutes les façons de sortir de l'échec sont justes ; Miguel dit laquelle tu as utilisée.
    exercices: (rng) => R(6, () => exSortir(rng, 'sortir')),
  },
  {
    id: 'interdit', titre: ['Les cases interdites', 'Forbidden squares'], sous: ['Le roi ne va pas en échec', 'The king never walks into check'],
    explication: [
      { texte: ['Le roi n’a jamais le droit d’aller sur une case attaquée. Ici, la tour noire surveille toute la 2e rangée : le roi blanc ne peut pas y monter.', 'The king may never move to an attacked square. Here the black rook covers the whole 2nd row: the white king can’t step onto it.'], fen: '4k3/8/8/8/8/8/r7/4K3 w - - 0 1', points: montrer('4k3/8/8/8/8/8/r7/4K3 w - - 0 1', 'e1') },
      { texte: ['C’est pour ça que deux rois ne sont jamais côte à côte : chacun attaquerait l’autre.', 'That’s why two kings are never side by side: each would attack the other.'], fen: '8/8/8/3k4/8/3K4/8/8 w - - 0 1', points: montrer('8/8/8/3k4/8/3K4/8/8 w - - 0 1', 'd3') },
    ],
    memo: [['Le roi ne va jamais sur une case attaquée.', 'The king never moves to an attacked square.'], ['Deux rois ne se touchent jamais.', 'Two kings never touch.'], ['Regarde toutes les pièces adverses avant de bouger ton roi.', 'Look at all the enemy pieces before moving your king.']],
    exercices: (rng) => [...R(3, () => exToutesRoi(rng)), ...R(3, () => exEnEchec(rng))],
  },
  {
    id: 'roque', titre: ['Le roque', 'Castling'], sous: ['Le roi se met à l’abri', 'The king gets to safety'],
    explication: [
      { texte: ['Le roque met ton roi à l’abri : le roi fait deux pas vers une tour, et la tour saute de l’autre côté du roi. C’est le seul coup où deux pièces bougent.', 'Castling puts your king in safety: the king takes two steps towards a rook, and the rook jumps to the other side of the king. It is the only move where two pieces move.'], fen: '4k3/8/8/8/8/8/5PPP/4K2R w K - 0 1', fleches: [{ from: 'e1', to: 'g1' }, { from: 'h1', to: 'f1' }] },
      { texte: ['Le petit roque se fait du côté du roi : le roi va en g1 et la tour en f1. C’est le plus courant.', 'Kingside castling (“short castling”) is on the king’s side: the king goes to g1 and the rook to f1. It is the most common.'], fen: '4k3/8/8/8/8/8/5PPP/4K2R w K - 0 1', fleches: [{ from: 'e1', to: 'g1' }, { from: 'h1', to: 'f1' }] },
      { texte: ['Le grand roque se fait du côté de la dame : le roi va en c1 et la tour en d1. « Grand », car la tour fait un plus long chemin (3 cases au lieu de 2).', 'Queenside castling (“long castling”) is on the queen’s side: the king goes to c1 and the rook to d1. “Long”, because the rook travels further (3 squares instead of 2).'], fen: 'r3k3/8/8/8/8/8/PPP5/R3K3 w Q - 0 1', fleches: [{ from: 'e1', to: 'c1' }, { from: 'a1', to: 'd1' }] },
      { texte: ['Tu peux roquer seulement si : ton roi et ta tour n’ont encore jamais bougé ; il n’y a rien entre eux ; ton roi n’est pas en échec ; et il ne passe ni n’arrive sur une case attaquée.', 'You may castle only if: your king and rook have never moved yet; there is nothing between them; your king is not in check; and it neither crosses nor lands on an attacked square.'], fen: '4k3/8/8/8/8/8/5PPP/4K2R w K - 0 1' },
      { texte: ['Pour roquer sur l’appli, touche ton roi puis la case à deux pas de lui.', 'To castle in the app, tap your king, then the square two steps away.'], fen: '4k3/8/8/8/8/8/5PPP/4K2R w K - 0 1', points: ['g1'] },
    ],
    memo: [['Petit roque côté roi, grand roque côté dame : le roi fait 2 pas, la tour passe de l’autre côté.', 'Short castling on the king’s side, long castling on the queen’s side: the king takes 2 steps, the rook goes to his other side.'], ['Roi et tour n’ont jamais bougé, rien entre eux.', 'King and rook have never moved, nothing between them.'], ['Pas en échec, pas de case attaquée sur le chemin ni à l’arrivée.', 'Not in check, no attacked square on the way or at the end.']],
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
    id: 'mat', titre: ['L’échec et mat', 'Checkmate'], sous: ['Le roi ne peut plus s’en sortir', 'The king can’t escape'],
    explication: [
      { texte: ['Échec et mat : le roi est en échec et AUCUNE des trois façons ne marche. La partie est finie : celui qui fait mat gagne.', 'Checkmate: the king is in check and NONE of the three ways works. The game is over: whoever checkmates wins.'], fen: '6k1/5ppp/8/8/8/8/8/3R2K1 w - - 0 1', fleches: [{ from: 'd1', to: 'd8' }] },
      { texte: ['Après la tour en d8 : le roi noir est attaqué, ses pions lui bloquent la fuite, et personne ne peut prendre la tour ni se mettre devant. Mat !', 'After the rook goes to d8: the black king is attacked, its pawns block its escape, and nobody can take the rook or block. Mate!'], fen: '3R2k1/5ppp/8/8/8/8/8/6K1 b - - 1 1' },
    ],
    memo: [['Mat = échec, et aucune façon de s’en sortir.', 'Mate = check, and no way out.'], ['Celui qui fait mat gagne la partie.', 'Whoever checkmates wins the game.'], ['On ne prend jamais le roi : le mat suffit.', 'You never capture the king: mate is enough.']],
    exercices: (rng) => [exEtatNoir(rng, 'mat', Q_MAT), exEtatNoir(rng, 'echec', Q_MAT), exEtatNoir(rng, 'rien', Q_MAT), ...R(3, () => exEtatNoir(rng, rng.pick(['mat', 'echec']), Q_MAT))],
  },
  {
    id: 'mat1', titre: ['Mat en un coup', 'Mate in one'], sous: ['Trouve le coup qui gagne', 'Find the winning move'],
    explication: [
      { texte: ['À toi de trouver des mats ! Cherche le coup qui met le roi adverse en échec sans qu’il puisse s’en sortir. Ces positions viennent de vraies parties (banque de problèmes Lichess).', 'Your turn to find mates! Look for the move that checks the enemy king with no way out. These positions come from real games (Lichess puzzle database).'], fen: '6k1/5ppp/8/8/8/8/8/3R2K1 w - - 0 1', fleches: [{ from: 'd1', to: 'd8' }] },
    ],
    memo: [['Cherche d’abord tous les échecs possibles.', 'First look at every possible check.'], ['Pour chacun : le roi peut-il fuir, prendre, ou se protéger ?', 'For each one: can the king flee, capture, or block?'], ['Si rien ne marche : c’est mat !', 'If nothing works: it’s mate!']],
    exercices: (rng) => R(6, () => exMatEn1(rng)),
  },
  {
    id: 'pat', titre: ['Le pat', 'Stalemate'], sous: ['Pas d’échec, mais aucun coup', 'No check, but no move'],
    explication: [
      { texte: ['Le pat : c’est à toi de jouer, ton roi n’est PAS en échec, mais tu n’as aucun coup permis. La partie est nulle : personne ne gagne.', 'Stalemate: it’s your turn, your king is NOT in check, but you have no legal move. The game is a draw: nobody wins.'], fen: '7k/5Q2/6K1/8/8/8/8/8 b - - 0 1' },
      { texte: ['Attention quand tu gagnes : laisse toujours une case au roi adverse, sauf si c’est pour faire mat !', 'Careful when you are winning: always leave the enemy king a square, unless you are giving mate!'], fen: '7k/5Q2/6K1/8/8/8/8/8 b - - 0 1' },
    ],
    memo: [['Pat = pas en échec, mais aucun coup possible.', 'Stalemate = not in check, but no move at all.'], ['Le pat, c’est une partie nulle.', 'Stalemate is a draw.'], ['Quand tu gagnes, fais attention à ne pas faire pat.', 'When you are winning, be careful not to stalemate.']],
    exercices: (rng) => [exEtatNoir(rng, 'pat', Q_PAT), exEtatNoir(rng, 'mat', Q_PAT), exEtatNoir(rng, 'rien', Q_PAT), ...R(3, () => exEtatNoir(rng, rng.pick(['pat', 'mat']), Q_PAT))],
  },
  {
    id: 'nulles', titre: ['Les parties nulles', 'Draws'], sous: ['Quand personne ne gagne', 'When nobody wins'],
    explication: [
      { texte: ['Une partie est nulle (personne ne gagne) s’il y a pat, si les deux joueurs sont d’accord, si la même position revient trois fois, ou si personne n’a assez de pièces pour faire mat. (Il existe aussi une règle plus rare : 50 coups de chaque côté sans prise ni coup de pion.)', 'A game is drawn (nobody wins) on stalemate, if both players agree, if the same position comes back three times, or if nobody has enough pieces to checkmate. (There is also a rarer rule: 50 moves each without a capture or a pawn move.)'], fen: '8/8/3k4/8/8/3K4/8/8 w - - 0 1' },
      { texte: ['Roi contre roi, ou un seul fou, ou un seul cavalier en plus : impossible de faire mat, c’est nulle. Avec une tour, une dame ou un pion, on peut encore gagner.', 'King against king, or just one extra bishop or knight: mate is impossible, it’s a draw. With a rook, a queen or a pawn, you can still win.'], fen: '8/8/3k4/8/8/3KB3/8/8 w - - 0 1' },
    ],
    memo: [['Nulle : pat, accord, 3 fois la même position…', 'Draw: stalemate, agreement, same position 3 times…'], ['… ou pas assez de pièces pour faire mat.', '… or not enough pieces to checkmate.'], ['Roi + fou ou roi + cavalier seul ne peut pas faire mat.', 'King + lone bishop or king + lone knight can’t checkmate.']],
    exercices: (rng) => [...R(4, () => exAssez(rng)), exChoix(['La même position revient 3 fois. Que se passe-t-il ?', 'The same position comes back 3 times. What happens?'], [['La partie est nulle', 'The game is a draw'], ['Celui qui a joué en premier gagne', 'Whoever moved first wins']], 0), exChoix(['Les deux joueurs sont d’accord pour arrêter, à égalité. C’est…', 'Both players agree to stop, level. It’s…'], [['Une partie nulle', 'A draw'], ['Une défaite pour les deux', 'A loss for both']], 0)],
  },
  {
    id: 'fin', titre: ['Comment finit une partie', 'How a game ends'], sous: ['Gagner, perdre, nulle', 'Win, lose, draw'],
    explication: [
      { texte: ['On gagne une partie par échec et mat. On gagne aussi quand l’adversaire abandonne (il arrête parce qu’il sait qu’il va perdre).', 'You win a game by checkmate. You also win when your opponent resigns (they stop because they know they will lose).'], fen: '3R2k1/5ppp/8/8/8/8/8/6K1 b - - 1 1' },
      { texte: ['Avec une pendule, chacun a son temps. Si ton temps est écoulé, tu perds… sauf si l’adversaire n’a plus assez de pièces pour faire mat : alors c’est nulle.', 'With a clock, each player has their own time. If your time runs out you lose… unless your opponent no longer has enough pieces to mate: then it’s a draw.'], fen: '8/8/3k4/8/8/3K4/8/8 w - - 0 1' },
    ],
    memo: [['Gagner : mat, ou l’adversaire abandonne, ou son temps est écoulé.', 'Win: mate, or your opponent resigns, or their time runs out.'], ['Nulle : pat, accord, 3 fois la même position, pas assez de pièces.', 'Draw: stalemate, agreement, same position 3 times, not enough pieces.'], ['Temps écoulé mais adversaire sans assez de pièces : nulle.', 'Time out but opponent without enough pieces: draw.']],
    exercices: (rng) => rng.shuffle([
      exChoix(['Ton adversaire abandonne. Qui gagne ?', 'Your opponent resigns. Who wins?'], [['Moi', 'Me'], ['Personne : c’est nulle', 'Nobody: it’s a draw']], 0),
      exChoix(['Ton temps est écoulé à la pendule, et ton adversaire a encore sa dame. Que se passe-t-il ?', 'Your time runs out, and your opponent still has their queen. What happens?'], [['Je perds la partie', 'I lose the game'], ['On continue sans pendule', 'We carry on without the clock']], 0),
      exChoix(['Le temps de ton adversaire est écoulé, mais tu n’as plus que ton roi. Que se passe-t-il ?', 'Your opponent’s time runs out, but you only have your king left. What happens?'], [['Je gagne', 'I win'], ['Partie nulle : je ne peux plus faire mat', 'A draw: I can no longer mate']], 1),
      exChoix(['Tu fais échec et mat. La partie…', 'You give checkmate. The game…'], [['est finie : tu as gagné', 'is over: you’ve won'], ['continue : il faut prendre le roi', 'goes on: you must capture the king']], 0),
      exEtatNoir(rng, rng.pick(['mat', 'pat']), Q_PAT),
      exAssez(rng),
    ]),
  },
  {
    id: 'dame', titre: ['Mater avec la dame', 'Mate with the queen'], sous: ['Roi et dame contre roi seul', 'King and queen against a lone king'],
    explication: [
      { texte: ['Avec ta dame, enferme le roi adverse dans une « boîte » qui rétrécit, en restant à un saut de cavalier de lui : il recule jusqu’au bord.', 'With your queen, shut the enemy king in a shrinking “box”, staying a knight’s jump away from it: it backs off to the edge.'], fen: '8/8/3k4/8/2Q5/8/8/4K3 w - - 0 1' },
      { texte: ['Quand il est au bord, fais venir ton roi pour protéger la dame, puis donne le mat. Attention au pat : laisse-lui toujours une case avant le dernier coup !', 'Once it’s on the edge, bring your king up to protect the queen, then give mate. Beware of stalemate: always leave it a square before the last move!'], fen: '3k4/8/3K4/8/8/8/8/6Q1 w - - 0 1', fleches: [{ from: 'g1', to: 'g8' }] },
    ],
    memo: [['La dame enferme le roi dans une boîte de plus en plus petite.', 'The queen shuts the king in a smaller and smaller box.'], ['Ton roi vient aider pour le dernier coup.', 'Your king comes to help for the last move.'], ['Attention au pat !', 'Beware of stalemate!']],
    exercices: (rng) => [...R(4, () => exMatDame(rng)), exEtatNoir(rng, 'pat', Q_PAT), exMatDame(rng)],
  },
];

// ---------- Épreuve du monde 2 : faire mat avec roi et dame contre l'ordinateur ----------
// Le roi noir n'est pas sur la colonne de la dame (bug du 20 déc. : il était en échec dès le départ).
export const DAME_FEN = '8/8/8/4k3/8/8/8/3QK3 w - - 0 1';
export const DAME_COUPS_MAX = 40;
export function issueDame(fen, coupsBlancs) {
  const c = new Chess(fen);
  if (c.isCheckmate()) return 'v';
  if (c.isStalemate() || c.isInsufficientMaterial()) return 'n';
  if (coupsBlancs >= DAME_COUPS_MAX) return 'n';
  return null;
}
// Le roi noir se défend simplement : prend la dame si elle n'est pas protégée, sinon va là où il garde le plus de cases.
export function coupRoiSeul(fen, rng = Math.random) {
  const c = new Chess(fen);
  const coups = c.moves({ verbose: true });
  if (!coups.length) return null;
  const prise = coups.find((m) => m.captured);
  if (prise) return prise;
  const libres = (m) => { const x = new Chess(fen); x.move(m); const y = new Chess(x.fen().replace(' w ', ' b ')); return y.moves().length; };
  const notes = coups.map((m) => ({ m, n: libres(m) + rng() * 0.5 }));
  return notes.sort((a, b) => b.n - a.n)[0].m;
}

// Aide des épreuves de mat (bouton « Aide ») : règles simples calculées par chess.js, pas une évaluation.
// Le mat s'il existe ; sinon un coup qui ne donne aucune pièce et ne fait pas pat, qui laisse le moins de cases au roi
// noir, puis qui rapproche ton roi du sien.
export function aideMat(fen) {
  const c = new Chess(fen);
  const coups = c.moves({ verbose: true });
  const dist = (a, b) => Math.max(Math.abs(FILES.indexOf(a[0]) - FILES.indexOf(b[0])), Math.abs(a[1] - b[1]));
  let best = null;
  for (const m of coups) {
    const x = new Chess(fen); x.move(m);
    if (x.isCheckmate()) return m;
    if (x.isStalemate()) continue;
    const rep = x.moves({ verbose: true });
    if (rep.some((r) => r.captured)) continue; // le roi noir prendrait une pièce
    const rois = x.board().flat().filter((q) => q?.type === 'k');
    const kb = rois.find((q) => q.color === 'b')?.square;
    const kw = rois.find((q) => q.color === 'w')?.square;
    // Avec la dame : la « boîte » du roi noir (les cases de son côté des lignes de la dame) doit rétrécir.
    const q = x.board().flat().find((p) => p?.type === 'q' && p.color === 'w')?.square;
    let boite = 0;
    if (q && kb) {
      const [qf, qr, kf, kr] = [FILES.indexOf(q[0]), Number(q[1]) - 1, FILES.indexOf(kb[0]), Number(kb[1]) - 1];
      const l = kf < qf ? qf : kf > qf ? 7 - qf : 8;
      const h = kr < qr ? qr : kr > qr ? 7 - qr : 8;
      boite = Math.max(3, l * h); // pas plus petit : sinon la dame tourne autour du roi noir au lieu de laisser venir ton roi
    }
    const note = boite * 100 + rep.length * 10 + (kb && kw ? dist(kb, kw) : 0) + (q && x.inCheck() ? 5 : 0); // un échec sans mat chasse le roi au lieu de l'enfermer
    if (!best || note < best.note) best = { m, note };
  }
  return best?.m || null;
}

// Petit rappel du monde précédent (avant de commencer un monde) : 6 exercices mélangés.
export const rappelDe = (monde, graine = 0) => examenDe(monde, `rappel${graine}`).filter((e) => e.type !== 'case').slice(0, 6);

// ---------- Monde 3 : ne rien donner (pièces attaquées, défendues, en prise ; échanges) ----------
const valeur = (t) => VALEURS[t] || 0;
const autreCouleur = (c) => (c === 'w' ? 'b' : 'w');
function piecesDe(c, couleur) {
  const out = [];
  for (const row of c.board()) for (const p of row) if (p && p.color === couleur && p.type !== 'k') out.push(p);
  return out;
}
// Pièces (hors roi) de « couleur » attaquées par l'adversaire et défendues par personne : elles sont « en prise ».
export function pendues(fen, couleur) {
  const c = partie(fen);
  return piecesDe(c, couleur).filter((p) => c.isAttacked(p.square, autreCouleur(couleur)) && !c.isAttacked(p.square, couleur)).map((p) => p.square);
}
export const attaquees = (fen, couleur) => { const c = partie(fen); return piecesDe(c, couleur).filter((p) => c.isAttacked(p.square, autreCouleur(couleur))).map((p) => p.square); };
export const defendue = (fen, sq) => { const c = partie(fen); const p = c.get(sq); return !!p && c.isAttacked(sq, p.color); };
export function materiel(fen, couleur) { return piecesDe(partie(fen), couleur).reduce((s, p) => s + valeur(p.type), 0); }
// Bilan matériel (Blancs − Noirs) quand chaque camp, à tour de rôle, prend ce qui l'arrange ou s'arrête (seulement des
// prises, calculées par chess.js) : il compte les échanges en entier (je prends, il reprend, je reprends…). Mat = ±100.
// (Calcul rapide : générateur interne de chess.js, sans fabriquer la notation de chaque coup.)
export const bilanBrut = (c) => { let s = 0; for (const p of c._board) if (p && p.type !== 'k') s += (p.color === 'w' ? 1 : -1) * valeur(p.type); return s; };
export function bilanPrises(c, prof = 5, a = -1000, b = 1000) {
  const coups = c._moves({ legal: true });
  if (!coups.length) return c.inCheck() ? (c.turn() === 'w' ? -100 : 100) : bilanBrut(c);
  const blanc = c.turn() === 'w';
  let mieux = bilanBrut(c);
  if (!prof) return mieux;
  if (blanc) a = Math.max(a, mieux); else b = Math.min(b, mieux);
  if (a >= b) return mieux;
  const prises = coups.filter((m) => m.captured).sort((x, y) => valeur(y.captured) - valeur(x.captured));
  for (const m of prises) {
    c._makeMove(m);
    const v = bilanPrises(c, prof - 1, a, b);
    c._undoMove();
    if (blanc) { mieux = Math.max(mieux, v); a = Math.max(a, v); } else { mieux = Math.min(mieux, v); b = Math.min(b, v); }
    if (a >= b) break;
  }
  return mieux;
}
// Ce que devient le matériel après le coup « mv » des Blancs, réponses comprises (0 = rien perdu, négatif = perdu).
export function gainCoup(fen, mv) {
  const c = new Chess(fen);
  const avant = bilanBrut(c);
  c.move({ from: mv.from, to: mv.to, promotion: mv.promotion || 'q' });
  return bilanPrises(c) - avant;
}
// Si les Blancs passaient leur tour : combien les Noirs gagneraient-ils (0 = rien de menacé) ?
const menace = (fen) => { const c = partie(auxNoirs(fen)); return bilanPrises(c) - bilanBrut(c); };
const auxNoirs = (fen) => { const p = fen.split(' '); p[1] = 'b'; p[3] = '-'; return p.join(' '); };
const BLANCHES = ['N', 'B', 'R', 'Q'];
const NOIRES = ['n', 'b', 'r', 'q', 'p'];
const tire = (rng, lot, n) => Array.from({ length: n }, () => rng.pick(lot));

// Toucher toutes ses pièces attaquées.
function exAttaquees(rng) {
  for (let i = 0; i < 400; i++) {
    const p = avecRois(rng, [...tire(rng, [...BLANCHES, 'P'], 3), ...tire(rng, NOIRES, 3)]);
    if (!p || p.c.inCheck()) continue;
    const cases = attaquees(p.fen, 'w');
    if (cases.length >= 1 && cases.length <= 3) return { type: 'marquer', fen: p.fen, cases, question: ['Touche toutes tes pièces attaquées par les Noirs, puis « Vérifier ».', 'Tap all your pieces attacked by Black, then “Check”.'] };
  }
  return null;
}
// La pièce entourée est attaquée : est-elle défendue ?
// true / false si toutes les prises noires sur sq disent la même chose (les Blancs peuvent / ne peuvent pas reprendre), null sinon.
export function reprise(fen, sq) {
  const c = partie(auxNoirs(fen));
  const rep = c.moves({ verbose: true }).filter((m) => m.to === sq).map((m) => {
    c.move(m); const ok = c.moves({ verbose: true }).some((x) => x.to === sq); c.undo(); return ok;
  });
  if (!rep.length || rep.some((x) => x !== rep[0])) return null;
  return rep[0];
}
function exDefendue(rng) {
  const veut = rng() < 0.5;
  for (let i = 0; i < 400; i++) {
    const p = avecRois(rng, [...tire(rng, [...BLANCHES, 'P'], 3), ...tire(rng, NOIRES, 2)]);
    if (!p || p.c.inCheck()) continue;
    // Réponse calculée exactement (audit 24 déc.) : on joue chaque prise noire possible et on cherche une reprise blanche
    // permise ; position écartée si les prises ne donnent pas toutes la même réponse.
    const cand = attaquees(p.fen, 'w').filter((sq) => reprise(p.fen, sq) === veut);
    if (!cand.length) continue;
    const sq = rng.pick(cand);
    return { type: 'choix', fen: p.fen, cible: sq, question: ['Ta pièce entourée est attaquée. Si les Noirs la prennent, peux-tu reprendre ?', 'Your circled piece is attacked. If Black takes it, can you take back?'], options: [['Oui : elle est défendue', 'Yes: it’s defended'], ['Non : elle est en prise', 'No: it’s hanging']], bonne: veut ? 0 : 1,
      raison: veut ? ['Une de tes pièces peut aller sur sa case : elle reprendrait.', 'One of your pieces can reach its square: it would take back.'] : ['Aucune de tes pièces ne peut aller sur sa case : personne ne reprend.', 'None of your pieces can reach its square: nobody takes back.'] };
  }
  return null;
}
// Une pièce blanche est en prise : la mettre à l'abri (fuir, la défendre ou prendre l'attaquant). Un coup est bon
// s'il ne perd rien, échanges comptés en entier (prendre la tour qui attaque, même si elle est reprise, c'est égal).
function exAbri(rng) {
  for (let i = 0; i < 600; i++) {
    const p = avecRois(rng, [...tire(rng, BLANCHES, 2), 'P', ...tire(rng, NOIRES, 2)]);
    if (!p || p.c.inCheck()) continue;
    const pend = pendues(p.fen, 'w');
    if (pend.length !== 1 || valeur(p.c.get(pend[0]).type) < 3 || menace(p.fen) > -3) continue;
    const coups = p.c.moves({ verbose: true });
    const bons = coups.filter((m) => coupConvient('abri', p.fen, m));
    if (bons.length && bons.length <= coups.length / 2) return { type: 'coup', special: 'abri', fen: p.fen, cible: pend[0] };
  }
  return null;
}
// Une pièce noire est en prise : la prendre (et rien d'autre ne se passe : aucune pièce blanche menacée).
function exGratuite(rng) {
  for (let i = 0; i < 600; i++) {
    const p = avecRois(rng, [...tire(rng, BLANCHES, 2), 'P', ...tire(rng, NOIRES, 3)]);
    if (!p || p.c.inCheck()) continue;
    const pend = pendues(p.fen, 'b').filter((sq) => valeur(p.c.get(sq).type) >= 3);
    if (pend.length !== 1 || menace(p.fen) < 0) continue;
    const coups = p.c.moves({ verbose: true });
    const prises = coups.filter((m) => m.captured);
    const bons = coups.filter((m) => coupConvient('gratuite', p.fen, m));
    const piegees = prises.filter((m) => gainCoup(p.fen, m) < 0);
    // Il faut aussi une prise piégée (on y perd) pour qu'il y ait un vrai choix.
    if (pend.length === 1 && bons.length && bons.every((m) => m.to === pend[0]) && piegees.length) return { type: 'coup', special: 'gratuite', fen: p.fen };
  }
  return null;
}
// « Bonne affaire ? » : tu gagnes la valeur de la pièce prise, tu perds la tienne si elle est reprise. Positions
// gardées seulement si ce calcul simple est le vrai bilan (aucune autre prise ne change l'histoire) et pas égal.
function exBonnePrise(rng) {
  const veut = rng() < 0.5;
  for (let i = 0; i < 800; i++) {
    const p = avecRois(rng, [...tire(rng, BLANCHES, 2), ...tire(rng, NOIRES, 3)]);
    if (!p || p.c.inCheck()) continue;
    const prises = p.c.moves({ verbose: true }).filter((m) => m.captured && m.piece !== 'k');
    if (!prises.length || menace(p.fen) < 0) continue;
    const simple = (m) => valeur(m.captured) - (defendue(p.fen, m.to) ? valeur(m.piece) : 0);
    const cand = prises.filter((m) => simple(m) !== 0 && (simple(m) > 0) === veut && gainCoup(p.fen, m) === simple(m)
      && (!defendue(p.fen, m.to) || (() => { const c = new Chess(p.fen); c.move(m); return c.moves({ verbose: true }).filter((x) => x.captured).length === c.moves({ verbose: true }).filter((x) => x.to === m.to).length; })()));
    if (!cand.length) continue;
    const m = rng.pick(cand);
    const def = defendue(p.fen, m.to);
    const gagne = valeur(m.captured);
    const perd = def ? valeur(m.piece) : 0;
    const raison = def
      ? [`Tu gagnes ${gagne}, puis les Noirs reprennent ta pièce : tu perds ${perd}.`, `You win ${gagne}, then Black takes back your piece: you lose ${perd}.`]
      : [`La pièce n’est pas défendue : tu gagnes ${gagne} sans rien perdre.`, `The piece isn’t defended: you win ${gagne} and lose nothing.`];
    return { type: 'choix', fen: p.fen, fleche: { from: m.from, to: m.to }, question: ['Tu joues le coup de la flèche. Bonne affaire ?', 'You play the arrow move. A good deal?'], options: [['Oui, je gagne du matériel', 'Yes, I win material'], ['Non, je perds plus que je gagne', 'No, I lose more than I win']], bonne: veut ? 0 : 1, raison };
  }
  return null;
}
// Avant de jouer, vérifie : lequel de ces 3 coups ne donne aucune pièce ?
function exVerifie(rng) {
  for (let i = 0; i < 600; i++) {
    const p = avecRois(rng, [...tire(rng, BLANCHES, 3), ...tire(rng, NOIRES, 3)]);
    if (!p || p.c.inCheck() || pendues(p.fen, 'w').length || menace(p.fen) < 0) continue;
    const coups = p.c.moves({ verbose: true }).filter((m) => !m.captured && m.piece !== 'k');
    const apres = (m) => { const c = new Chess(p.fen); c.move(m); return c.fen(); };
    const mauvais = coups.filter((m) => pendues(apres(m), 'w').includes(m.to) && gainCoup(p.fen, m) <= -valeur(m.piece));
    if (mauvais.length < 2) continue;
    const surs = rng.shuffle(coups.filter((m) => !mauvais.includes(m))).slice(0, 6).filter((m) => gainCoup(p.fen, m) >= 0);
    if (!surs.length || mauvais.length < 2) continue;
    const choix = rng.shuffle([rng.pick(surs), ...rng.shuffle(mauvais).slice(0, 2)]);
    const noms = choix.map((m) => [`${nomPiece(m.piece, 'fr')} en ${m.to}`, `${nomPiece(m.piece, 'en')} to ${m.to}`].map((x) => x.charAt(0).toUpperCase() + x.slice(1)));
    if (new Set(noms.map((n) => n[0])).size < 3) continue;
    const bonne = choix.findIndex((m) => surs.includes(m));
    return { type: 'choix', fen: p.fen, question: ['Lequel de ces coups ne donne aucune pièce aux Noirs ?', 'Which of these moves doesn’t give Black a piece?'], options: noms, bonne, fleches: choix.map((m) => ({ from: m.from, to: m.to })), raison: ['Les deux autres coups posent ta pièce sur une case attaquée et pas défendue.', 'The other two moves put your piece on an attacked, undefended square.'] };
  }
  return null;
}

COURS[3] = [
  {
    id: 'attaque', titre: ['Qui est attaqué ?', 'What is attacked?'], sous: ['Regarde les pièces adverses', 'Look at the enemy pieces'],
    explication: [
      { texte: ['Une pièce est « attaquée » quand une pièce adverse pourrait la prendre au prochain coup. Ici, le fou noir attaque ton cavalier.', 'A piece is “attacked” when an enemy piece could capture it next move. Here the black bishop attacks your knight.'], fen: '4k3/8/8/1b6/8/3N4/8/4K3 w - - 0 1', fleches: [{ from: 'b5', to: 'd3' }] },
      { texte: ['Avant chaque coup, demande-toi : « Qu’est-ce que les Noirs attaquent ? » C’est la première habitude des bons joueurs.', 'Before every move, ask yourself: “What is Black attacking?” It’s good players’ first habit.'], fen: '4k3/8/8/1b6/8/3N4/8/4K3 w - - 0 1' },
    ],
    memo: [['Attaquée = l’adversaire pourrait la prendre.', 'Attacked = the opponent could capture it.'], ['Regarde chaque pièce adverse et ce qu’elle vise.', 'Look at each enemy piece and what it targets.'], ['Fais-le avant chaque coup.', 'Do it before every move.']],
    exercices: (rng) => R(6, () => exAttaquees(rng)),
  },
  {
    id: 'defendue', titre: ['Défendue ou en prise ?', 'Defended or hanging?'], sous: ['Qui reprend ?', 'Who takes back?'],
    explication: [
      { texte: ['Le fou noir attaque ton cavalier (flèche rouge) : il peut le prendre.', 'The black bishop attacks your knight (red arrow): it can take it.'], fen: '4k3/8/8/b7/8/2N5/1P6/4K3 w - - 0 1', fleches: [{ from: 'a5', to: 'c3', kind: 'threat' }] },
      { texte: ['Mais s’il le prend, ton pion reprend le fou (flèche verte). Ton cavalier est « défendu ».', 'But if it takes, your pawn takes the bishop back (green arrow). Your knight is “defended”.'], fen: '4k3/8/8/b7/8/2N5/1P6/4K3 w - - 0 1', fleches: [{ from: 'a5', to: 'c3', kind: 'threat' }, { from: 'b2', to: 'c3' }] },
      { texte: ['Ici, la tour noire attaque ton fou, et aucune de tes pièces ne peut reprendre. Ton fou est « en prise » : un cadeau.', 'Here the black rook attacks your bishop, and none of your pieces can take back. Your bishop is “hanging”: a gift.'], fen: '4k3/8/8/8/r2B4/8/8/4K3 w - - 0 1', fleches: [{ from: 'a4', to: 'd4', kind: 'threat' }] },
      { texte: ['Une seule question : « S’il la prend, est-ce que je peux reprendre ? » Oui : défendue. Non : en prise.', 'Just one question: “If it’s taken, can I take back?” Yes: defended. No: hanging.'], fen: '4k3/8/8/b7/8/2N5/1P6/4K3 w - - 0 1', fleches: [{ from: 'b2', to: 'c3' }] },
      { texte: ['Attention, compte ! Ton cavalier d5 est attaqué 2 fois (flèches rouges) et défendu 1 seule fois (flèche verte).', 'Careful, count! Your knight on d5 is attacked twice (red arrows) and defended only once (green arrow).'], fen: '4k3/8/1n3n2/3N4/8/2N5/8/4K3 w - - 0 1', fleches: [{ from: 'b6', to: 'd5', kind: 'threat' }, { from: 'f6', to: 'd5', kind: 'threat' }, { from: 'c3', to: 'd5' }] },
      { texte: ['Il prend, tu reprends, il reprend encore : il a pris 2 cavaliers, toi 1 seul. Plus d’attaquants que de défenseurs : ta pièce est quand même en prise.', 'They take, you take back, they take again: they took 2 knights, you only 1. More attackers than defenders: your piece is still hanging.'], fen: '4k3/8/1n3n2/3N4/8/2N5/8/4K3 w - - 0 1', fleches: [{ from: 'b6', to: 'd5', kind: 'threat' }, { from: 'f6', to: 'd5', kind: 'threat' }, { from: 'c3', to: 'd5' }] },
    ],
    memo: [['Défendue = une de tes pièces peut reprendre.', 'Defended = one of your pieces can take back.'], ['En prise = attaquée et pas défendue.', 'Hanging = attacked and not defended.'], ['Compte : plus d’attaquants que de défenseurs = en prise.', 'Count: more attackers than defenders = hanging.']],
    exercices: (rng) => [...R(3, () => exDefendue(rng)), exChoix(['Ta pièce est attaquée 2 fois et défendue 1 seule fois. Est-elle en sécurité ?', 'Your piece is attacked twice and defended only once. Is it safe?'], [['Oui', 'Yes'], ['Non', 'No']], 1, { raison: ['Il prend, tu reprends, il reprend encore : tu perds une pièce de plus que lui.', 'They take, you take back, they take again: you lose one piece more than they do.'] }), ...R(2, () => exAttaquees(rng))],
  },
  {
    id: 'abri', titre: ['Mettre à l’abri', 'Getting to safety'], sous: ['Sauve ta pièce en prise', 'Save your hanging piece'],
    explication: [
      { texte: ['Ta pièce est en prise ? Trois solutions : la déplacer sur une case sûre, la défendre, ou prendre la pièce qui l’attaque.', 'Your piece is hanging? Three solutions: move it to a safe square, defend it, or capture the attacker.'], fen: '4k3/8/8/1b6/8/3N4/8/4K3 w - - 0 1', fleches: [{ from: 'd3', to: 'e5' }] },
    ],
    memo: [['Déplace-la sur une case où rien ne l’attaque…', 'Move it to a square where nothing attacks it…'], ['… ou défends-la avec une autre pièce…', '… or defend it with another piece…'], ['… ou prends la pièce qui l’attaque.', '… or capture the attacking piece.']],
    exercices: (rng) => R(6, () => exAbri(rng)),
  },
  {
    id: 'gratuite', titre: ['Les pièces gratuites', 'Free pieces'], sous: ['Prends ce qu’on te donne', 'Take what you’re given'],
    explication: [
      { texte: ['L’adversaire aussi se trompe ! Quand une de ses pièces est en prise, prends-la : c’est gratuit. Ici, la tour noire n’est pas défendue.', 'Your opponent makes mistakes too! When one of their pieces is hanging, take it: it’s free. Here the black rook isn’t defended.'], fen: '4k3/8/8/8/2r5/8/3N4/4K3 w - - 0 1', fleches: [{ from: 'd2', to: 'c4' }] },
      { texte: ['Mais attention : si la pièce est défendue, ta pièce sera reprise. Vérifie toujours avant de prendre.', 'But careful: if the piece is defended, yours will be taken back. Always check before capturing.'], fen: '4k3/8/8/8/2r5/8/3N4/4K3 w - - 0 1' },
    ],
    memo: [['Pièce adverse en prise = prends-la.', 'Enemy piece hanging = take it.'], ['Défendue ? Alors réfléchis avant.', 'Defended? Then think first.'], ['Cherche les cadeaux à chaque coup.', 'Look for gifts every move.']],
    exercices: (rng) => { const l = []; for (let i = 0; i < 30 && l.length < 6; i++) { const e = exGratuite(rng); if (e) l.push(e); } return l; }, // toujours 6 (un tirage peut échouer)
  },
  {
    id: 'echange', titre: ['Les échanges', 'Trades'], sous: ['Combien je gagne, combien je perds', 'How much I win, how much I lose'],
    explication: [
      { texte: ['Prendre une pièce défendue, c’est faire un échange : tu prends, puis l’adversaire reprend. Compte avec les valeurs : pion 1, cavalier 3, fou 3, tour 5, dame 9.', 'Capturing a defended piece is a trade: you take, then your opponent takes back. Count with the values: pawn 1, knight 3, bishop 3, rook 5, queen 9.'], fen: '4k3/8/2p5/3n4/8/8/8/3QK3 w - - 0 1', fleches: [{ from: 'd1', to: 'd5' }] },
      { texte: ['Ici, ta dame (9) prend le cavalier (3), puis le pion la reprend : tu gagnes 3 mais tu perds 9. Mauvaise affaire !', 'Here your queen (9) takes the knight (3), then the pawn takes back: you win 3 but lose 9. Bad deal!'], fen: '4k3/8/2p5/3n4/8/8/8/3QK3 w - - 0 1' },
    ],
    memo: [['Pièce défendue : tu prends, il reprend.', 'Defended piece: you take, they take back.'], ['Bonne affaire si ce que tu prends vaut au moins ta pièce.', 'Good deal if what you take is worth at least your piece.'], ['Pièce égale contre pièce égale : un échange équilibré.', 'Equal piece for equal piece: an even trade.']],
    exercices: (rng) => [exChoix(['Ton cavalier (3) prend un fou (3) défendu. Ce que tu gagnes et ce que tu perds…', 'Your knight (3) takes a defended bishop (3). What you win and what you lose…'], [['C’est égal : un échange', 'It’s equal: a trade'], ['Je perds beaucoup', 'I lose a lot']], 0), ...R(5, () => exBonnePrise(rng))],
  },
  {
    id: 'verifie', titre: ['Avant de jouer, vérifie', 'Check before you move'], sous: ['La case est-elle sûre ?', 'Is the square safe?'],
    explication: [
      { texte: ['Avant de poser une pièce, regarde la case d’arrivée : est-elle attaquée ? Si oui, est-elle défendue ? Sinon, tu donnes ta pièce.', 'Before putting a piece down, look at its new square: is it attacked? If so, is it defended? If not, you’re giving your piece away.'], fen: '4k3/8/2p5/8/8/2N5/8/4K3 w - - 0 1', fleches: [{ from: 'c3', to: 'd5' }] },
    ],
    memo: [['Regarde la case d’arrivée.', 'Look at the destination square.'], ['Attaquée et pas défendue ? Ne joue pas ce coup.', 'Attacked and not defended? Don’t play that move.'], ['C’est l’habitude qui fait gagner le plus de parties.', 'This habit wins more games than any other.']],
    exercices: (rng) => R(6, () => exVerifie(rng)),
  },
];

// ---------- Épreuve du monde 3 : jouer 12 coups sans rien donner ----------
export const RIEN_FEN = 'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/2N2N2/PPPP1PPP/R1BQK2R w KQkq - 0 1';
export const RIEN_COUPS = 12;
export const bilanRien = (fen) => materiel(fen, 'w') - materiel(fen, 'b');
export function issueRien(fen, coupsBlancs) {
  const c = new Chess(fen);
  if (c.isCheckmate()) return c.turn() === 'b' ? 'v' : 'd';
  if (c.isDraw() || c.isStalemate()) return 'n';
  const bilan = bilanRien(fen);
  if (bilan <= -3) return 'd';
  if (c.turn() === 'w' && coupsBlancs >= RIEN_COUPS) return bilan >= 0 ? 'v' : 'd';
  return null;
}
// L'ordinateur prend seulement ce qui est gratuit (la règle du cours) ; sinon il joue un coup sûr,
// et une fois sur quatre un coup au hasard (il peut alors laisser une pièce en prise : à toi de la voir).
export function coupRien(fen, rng = Math.random) {
  const c = new Chess(fen);
  const coups = c.moves({ verbose: true });
  if (!coups.length) return null;
  const mat = coups.find((m) => { const x = new Chess(fen); x.move(m); return x.isCheckmate(); });
  if (mat) return mat;
  const gains = coups.filter((m) => m.captured && !defendue(fen, m.to));
  if (gains.length) return gains.sort((a, b) => valeur(b.captured) - valeur(a.captured))[0];
  if (rng() < 0.25) return coups[Math.floor(rng() * coups.length)];
  const surs = coups.filter((m) => { const x = new Chess(fen); x.move(m); return !pendues(x.fen(), 'b').length; });
  const lot = surs.length ? surs : coups;
  return lot[Math.floor(rng() * lot.length)];
}


// ---------- Monde 4 : bien commencer (centre, sortir ses pièces, roquer) ----------
// Débuts de partie joués coup par coup par chess.js (aucune évaluation : seulement les règles et les conseils de base).
const DEBUTS = ['e4 e5', 'd4 d5', 'e4 c5', 'd4 Nf6', 'e4 e6', 'e4 c6', 'c4 e5', 'Nf3 d5', 'e4 e5 Nf3 Nc6', 'd4 d5 Nf3 Nf6',
  'e4 e5 Nf3 Nf6', 'd4 d5 c4 e6', 'e4 d5 exd5 Qxd5', 'e4 e6 d4 d5', 'e4 c6 d4 d5', 'e4 e5 Nf3 Nc6 Bc4 Bc5', 'e4 e5 Nf3 Nc6 Bb5 Nf6',
  'e4 e5 Nf3 Nf6 Bc4 Nc6', 'd4 d5 Nf3 Nf6 e3 e6 Bd3 c5', 'd4 Nf6 Nf3 g6 g3 Bg7 Bg2 O-O', 'e4 c5 Nf3 Nc6 Bb5 g6', 'e4 e6 d4 d5 Nc3 Nf6',
  'd4 d5 c4 e6 Nc3 Nf6 Bg5 Be7', 'e4 e5 Nf3 Nc6 Bc4 Nf6', 'd4 d5 Bf4 Nf6 e3 e6 Nf3 c5', 'e4 c6 d4 d5 Nc3 dxe4'];
const fenDebut = (san) => { const c = new Chess(); for (const m of san.split(' ')) c.move(m); return c.fen(); };
const FENS_DEBUT = DEBUTS.map(fenDebut);
const nomCoup = (m) => ['fr', 'en'].map((lg) => { const t = `${nomPiece(m.piece, lg)} ${lg === 'fr' ? 'en' : 'to'} ${m.to}`; return t.charAt(0).toUpperCase() + t.slice(1); });
function troisCoups(rng, fen, bons, mauvais, question, raison) {
  if (!bons.length || mauvais.length < 2) return null;
  const choix = rng.shuffle([rng.pick(bons), ...rng.shuffle(mauvais).slice(0, 2)]);
  const noms = choix.map(nomCoup);
  if (new Set(noms.map((n) => n[0])).size < 3) return null;
  return { type: 'choix', fen, question, options: noms, bonne: choix.findIndex((m) => bons.includes(m)), fleches: choix.map((m) => ({ from: m.from, to: m.to })), raison };
}
const AU_CENTRE = ['d4', 'e4'];
function exCentre(rng) {
  for (let i = 0; i < 50; i++) {
    const fen = rng() < 0.4 ? DEPART : rng.pick(FENS_DEBUT.slice(0, 8));
    const c = new Chess(fen);
    const coups = c.moves({ verbose: true });
    const apres = (m) => { const x = new Chess(fen); x.move(m); return x.fen(); };
    const bons = coups.filter((m) => m.piece === 'p' && AU_CENTRE.includes(m.to) && !pendues(apres(m), 'w').includes(m.to));
    const mauvais = coups.filter((m) => (m.piece === 'p' && 'abgh'.includes(m.to[0])) || (m.piece === 'n' && 'ah'.includes(m.to[0])));
    const ex = troisCoups(rng, fen, bons, mauvais, ['Lequel de ces coups prend le centre ?', 'Which of these moves takes the centre?'], ['Un pion en d4 ou en e4 occupe le centre et ouvre la route à tes fous et à ta dame.', 'A pawn on d4 or e4 holds the centre and opens the way for your bishops and queen.']);
    if (ex) return ex;
  }
  return null;
}
// Mat du berger : le faire avec les Blancs, ou l'empêcher avec les Noirs (positions jouées par chess.js).
const BERGER_MAT = ['e4 e5 Bc4 Nc6 Qh5 Nf6', 'e4 e5 Qh5 Nc6 Bc4 Nf6', 'e4 e5 Bc4 Nc6 Qf3 d6', 'e4 e5 Qf3 Nc6 Bc4 Nd4', 'e4 e5 Bc4 Bc5 Qh5 Nf6', 'e4 e5 Qh5 Nc6 Bc4 d6'].map(fenDebut);
const BERGER_PARER = ['e4 e5 Bc4 Nc6 Qh5', 'e4 e5 Qh5 Nc6 Bc4', 'e4 e5 Bc4 Nc6 Qf3', 'e4 e5 Qf3 Nc6 Bc4', 'e4 e5 Bc4 Bc5 Qh5', 'e4 e5 Bc4 Bc5 Qf3'].map(fenDebut);
const LOTS_BERGER = {};
function exBerger(rng, quoi) {
  const lot = LOTS_BERGER[quoi] ||= (quoi === 'mat' ? BERGER_MAT : BERGER_PARER).filter((fen) => bonsCoups(quoi, fen).length);
  return lot.length ? { type: 'coup', special: quoi, fen: rng.pick(lot) } : null;
}
function exDevelopper(rng) {
  for (let i = 0; i < 50; i++) {
    const fen = rng.pick([DEPART, ...FENS_DEBUT]);
    const bons = new Chess(fen).moves({ verbose: true }).filter((m) => coupConvient('developpe', fen, m));
    if (bons.length) return { type: 'coup', special: 'developpe', fen };
  }
  return null;
}
function exConseils(rng) {
  for (let i = 0; i < 80; i++) {
    const fen = rng.pick(FENS_DEBUT);
    const coups = new Chess(fen).moves({ verbose: true });
    const bons = coups.filter((m) => coupConvient('developpe', fen, m));
    const mauvais = coups.filter((m) => (m.piece === 'q' && !m.captured) || (m.piece === 'p' && 'ah'.includes(m.to[0])) || (m.piece === 'r' && !m.captured) || (m.piece === 'n' && 'ah'.includes(m.to[0])));
    const ex = troisCoups(rng, fen, bons, mauvais, ['Lequel de ces coups suit les 3 principes de l’ouverture ?', 'Which of these moves follows the 3 opening principles?'], ['Sortir un cavalier ou un fou vers le centre prépare le roque. La dame et les tours sortent plus tard, un cavalier au bord touche peu de cases, et les pions du bord n’aident pas le centre.', 'Bringing a knight or bishop out towards the centre prepares castling. The queen and rooks come out later, a knight on the edge reaches few squares, and edge pawns don’t help the centre.']);
    if (ex) return ex;
  }
  return null;
}
const peutRoquer = (c) => c.moves({ verbose: true }).some((m) => /[kq]/.test(m.flags));
function exRoqueDebut(rng) {
  for (let i = 0; i < 80; i++) {
    const fen = rng.pick(FENS_DEBUT);
    if (peutRoquer(new Chess(fen))) return { type: 'coup', special: 'roque', fen };
  }
  return null;
}
function exPeutRoquer(rng) {
  const veut = rng() < 0.5;
  for (let i = 0; i < 80; i++) {
    const fen = rng.pick(FENS_DEBUT);
    const c = new Chess(fen);
    if (peutRoquer(c) !== veut) continue;
    const raison = veut ? ['Le roi et la tour n’ont pas bougé, et plus rien n’est entre eux.', 'The king and rook haven’t moved, and nothing is left between them.'] : ['Il reste des pièces entre ton roi et tes tours : sors d’abord ton cavalier et ton fou.', 'There are still pieces between your king and rooks: bring out your knight and bishop first.'];
    return { type: 'choix', fen, question: ['Peux-tu roquer maintenant ?', 'Can you castle now?'], options: [['Oui', 'Yes'], ['Non, pas encore', 'No, not yet']], bonne: veut ? 0 : 1, raison };
  }
  return null;
}

COURS[4] = [
  {
    id: 'centre', titre: ['Les 3 principes de l’ouverture · le centre', 'The 3 opening principles · the centre'], sous: ['Prendre le centre', 'Taking the centre'],
    explication: [
      { texte: ['Pour bien commencer une partie (l’ouverture), il y a 3 principes : 1. prendre le centre, 2. développer ses pièces (sortir cavaliers et fous), 3. mettre son roi à l’abri (roquer). Tout ce monde parle de ça !', 'To start a game well there are 3 principles: 1. take the centre, 2. develop your pieces (bring out knights and bishops), 3. get your king to safety (castle). This whole world is about them!'], fen: DEPART },
      { texte: ['Principe 1 : le centre, ce sont les 4 cases du milieu (d4, e4, d5, e5). Pourquoi ? Une pièce au centre touche beaucoup plus de cases : ce cavalier en e4 en contrôle 8…', 'Principle 1: the centre is the 4 middle squares (d4, e4, d5, e5). Why? A piece in the centre reaches far more squares: this knight on e4 controls 8…'], fen: '4k3/8/8/8/4N3/8/8/4K3 w - - 0 1', points: montrer('4k3/8/8/8/4N3/8/8/4K3 w - - 0 1', 'e4') },
      { texte: ['… et dans le coin, il n’en contrôle que 2. Le centre est aussi le carrefour de l’échiquier : de là, tes pièces vont vite d’un côté comme de l’autre.', '… while in the corner it controls only 2. The centre is also the crossroads of the board: from there your pieces quickly reach either side.'], fen: '4k3/8/8/8/8/8/8/N3K3 w - - 0 1', points: montrer('4k3/8/8/8/8/8/8/N3K3 w - - 0 1', 'a1') },
      { texte: ['Alors on commence par un pion du centre : il prend de la place et ouvre la route à ton fou et à ta dame. Les pions du bord (a, b, g, h) peuvent attendre.', 'So start with a centre pawn: it takes space and opens the way for your bishop and queen. Edge pawns (a, b, g, h) can wait.'], fen: DEPART, fleches: [{ from: 'e2', to: 'e4' }, { from: 'd2', to: 'd4' }] },
    ],
    memo: [['Les 3 principes : centre, développement, roi à l’abri.', 'The 3 principles: centre, development, king safety.'], ['Au centre, une pièce touche plus de cases.', 'In the centre, a piece reaches more squares.'], ['Commence par un pion du centre.', 'Start with a centre pawn.']],
    exercices: (rng) => [{ type: 'marquer', fen: fenDe({}), cases: ['d4', 'e4', 'd5', 'e5'], question: ['Touche les 4 cases du centre, puis « Vérifier ».', 'Tap the 4 centre squares, then “Check”.'] }, ...R(5, () => exCentre(rng))],
  },
  {
    id: 'developper', titre: ['Sortir ses pièces', 'Developing your pieces'], sous: ['Cavaliers et fous d’abord', 'Knights and bishops first'],
    explication: [
      { texte: ['Principe 2 : développer ses pièces. Sors tes cavaliers et tes fous de leur case de départ, de préférence vers le centre : ils seront prêts à attaquer et à défendre, et la place se libère pour roquer.', 'Principle 2: develop your pieces. Bring your knights and bishops off their starting squares, ideally towards the centre: they’ll be ready to attack and defend, and the way clears for castling.'], fen: fenDebut('e4 e5'), fleches: [{ from: 'g1', to: 'f3' }, { from: 'f1', to: 'c4' }] },
      { texte: ['Garde ta dame à la maison au début : sortie trop tôt, elle se fait chasser par les pièces adverses et tu perds du temps.', 'Keep your queen at home early on: brought out too soon, it gets chased by enemy pieces and you lose time.'], fen: fenDebut('e4 e5') },
    ],
    memo: [['Sors un cavalier ou un fou à chaque coup.', 'Bring out a knight or bishop each move.'], ['Pose-le sur une case sûre.', 'Put it on a safe square.'], ['La dame attend un peu.', 'The queen waits a little.']],
    exercices: (rng) => [...R(4, () => exDevelopper(rng)), ...R(2, () => exConseils(rng))],
  },
  {
    id: 'roquer', titre: ['Roquer tôt', 'Castle early'], sous: ['Ton roi à l’abri', 'Your king in safety'],
    explication: [
      { texte: ['Principe 3 : mettre ton roi à l’abri. Quand ton cavalier et ton fou sont sortis, roque : ton roi se cache derrière ses pions, loin du centre où les pièces se battent, et ta tour entre en jeu.', 'Principle 3: get your king to safety. Once your knight and bishop are out, castle: your king hides behind its pawns, away from the centre where the pieces fight, and your rook joins the game.'], fen: fenDebut('e4 e5 Nf3 Nc6 Bc4 Bc5'), fleches: [{ from: 'e1', to: 'g1' }] },
    ],
    memo: [['Sors les pièces entre le roi et la tour…', 'Bring out the pieces between king and rook…'], ['… puis roque, souvent du côté du roi.', '… then castle, often on the king’s side.'], ['Un roi au milieu est plus facile à attaquer.', 'A king in the middle is easier to attack.']],
    exercices: (rng) => [...R(3, () => exRoqueDebut(rng)), ...R(3, () => exPeutRoquer(rng))],
  },
  {
    id: 'berger', titre: ['Le mat du berger', 'The Scholar’s mate'], sous: ['Le piège des débutants', 'The beginners’ trap'],
    explication: [
      { texte: ['Le piège le plus connu : la dame et le fou blancs visent ensemble la case f7, protégée seulement par le roi noir.', 'The best-known trap: the white queen and bishop both aim at f7, defended only by the black king.'], fen: fenDebut('e4 e5 Bc4 Nc6 Qh5 Nf6'), fleches: [{ from: 'c4', to: 'f7' }, { from: 'h5', to: 'f7' }] },
      { texte: ['Si les Noirs ne font rien, la dame prend en f7 : échec et mat en 4 coups ! C’est le « mat du berger ».', 'If Black does nothing, the queen takes on f7: checkmate in 4 moves! That’s the “Scholar’s mate”.'], fen: fenDebut('e4 e5 Bc4 Nc6 Qh5 Nf6'), fleches: [{ from: 'h5', to: 'f7' }] },
      { texte: ['Avec les Noirs, regarde toujours f7 et défends-la à temps : par exemple, avance le pion de g7 en g6 pour couper la route de la dame, ou mets ta dame en e7 pour protéger f7.', 'With Black, always watch f7 and defend it in time: for example, push the g7 pawn to g6 to block the queen’s path, or put your queen on e7 to protect f7.'], fen: fenDebut('e4 e5 Bc4 Nc6 Qh5'), fleches: [{ from: 'g7', to: 'g6' }], camp: 'b' },
    ],
    memo: [['Dame + fou contre f7 : attention au mat du berger.', 'Queen + bishop against f7: beware the Scholar’s mate.'], ['Avec les Noirs, protège f7 à temps.', 'With Black, defend f7 in time.'], ['Sortir sa dame tôt ne marche que si l’adversaire se trompe.', 'Bringing the queen out early only works if your opponent slips.']],
    exercices: (rng) => rng.shuffle([...R(3, () => exBerger(rng, 'mat')), ...R(3, () => exBerger(rng, 'parer'))]),
  },
  {
    id: 'conseils', titre: ['Les 3 principes de l’ouverture', 'The 3 opening principles'], sous: ['Centre, pièces, roque', 'Centre, pieces, castling'],
    explication: [
      { texte: ['Les 3 principes de l’ouverture ensemble : 1. prendre le centre, 2. développer ses pièces, 3. mettre son roi à l’abri. Et ne donne aucune pièce (monde 3) !', 'The 3 principles together: 1. take the centre, 2. develop your pieces, 3. get your king to safety. And give nothing away (world 3)!'], fen: fenDebut('e4 e5 Nf3 Nc6 Bc4 Bc5') },
    ],
    memo: [['1. Un pion au centre.', '1. A pawn in the centre.'], ['2. Cavaliers et fous dehors.', '2. Knights and bishops out.'], ['3. Roque.', '3. Castle.']],
    exercices: (rng) => [...R(4, () => exConseils(rng)), exCentre(rng), exPeutRoquer(rng)],
  },
];

// ---------- Épreuve du monde 4 : un bon début de partie (2 cavaliers, 2 fous sortis, roque, rien donné) ----------
export const DEBUT_COUPS = 12;
export function etatDebut(fen) {
  const c = partie(fen);
  const blanches = piecesDe(c, 'w');
  // Sorti = plus sur sa case de départ (une pièce échangée en route compte comme sortie).
  const cavaliers = 2 - blanches.filter((p) => p.type === 'n' && ['b1', 'g1'].includes(p.square)).length;
  const fous = 2 - blanches.filter((p) => p.type === 'b' && ['c1', 'f1'].includes(p.square)).length;
  const est = (sq, t) => c.get(sq)?.type === t && c.get(sq)?.color === 'w';
  return { cavaliers, fous, roque: (est('g1', 'k') && est('f1', 'r')) || (est('c1', 'k') && est('d1', 'r')) };
}
export function issueDebut(fen, coupsBlancs) {
  const c = new Chess(fen);
  if (c.isCheckmate()) return c.turn() === 'b' ? 'v' : 'd';
  if (c.isDraw()) return 'n';
  if (bilanRien(fen) <= -3) return 'd';
  if (c.turn() !== 'w') return null;
  const e = etatDebut(fen);
  if (e.cavaliers === 2 && e.fous === 2 && e.roque && bilanRien(fen) >= 0) return 'v';
  return coupsBlancs >= DEBUT_COUPS ? 'd' : null;
}

// ---------- Monde 5 : les coups qui gagnent (fourchette, clouage, mats simples) ----------
// Cibles d'une pièce blanche : le roi noir, ou une pièce noire qui vaut au moins 3.
function cibles(c, sq) {
  return piecesDe(c, 'b').concat(c.board().flat().filter((p) => p && p.type === 'k' && p.color === 'b'))
    .filter((p) => (p.type === 'k' || valeur(p.type) >= 3) && c.attackers(p.square, 'w').includes(sq)).map((p) => p.square);
}
// Vrai clouage : la pièce longue (fou, tour, dame) en « sq » vise le roi adverse avec exactement une pièce adverse
// entre les deux, qui ne peut pas prendre le long de cette ligne. Renvoie la case de la pièce clouée, sinon null.
export function clouage(c, sq) {
  const att = c.get(sq);
  if (!att || !['b', 'r', 'q'].includes(att.type)) return null;
  const roi = c.board().flat().find((p) => p && p.type === 'k' && p.color !== att.color);
  if (!roi) return null;
  const dx = FILES.indexOf(roi.square[0]) - FILES.indexOf(sq[0]);
  const dy = Number(roi.square[1]) - Number(sq[1]);
  const droite = dx === 0 || dy === 0;
  if (!droite && Math.abs(dx) !== Math.abs(dy)) return null;
  if ((droite && att.type === 'b') || (!droite && att.type === 'r')) return null;
  const sx = Math.sign(dx); const sy = Math.sign(dy);
  const entre = [];
  for (let k = 1; k < Math.max(Math.abs(dx), Math.abs(dy)); k++) {
    const x = `${FILES[FILES.indexOf(sq[0]) + k * sx]}${Number(sq[1]) + k * sy}`;
    const q = c.get(x);
    if (q) entre.push({ ...q, square: x });
  }
  if (entre.length !== 1) return null;
  const pc = entre[0];
  if (pc.color === att.color || pc.type === 'q' || pc.type === (droite ? 'r' : 'b')) return null;
  return pc.square;
}
function exFourchette(rng) {
  for (let i = 0; i < 3000; i++) {
    const p = avecRois(rng, ['N', rng.pick(['r', 'q', 'b']), rng.pick(['r', 'q', 'n']), ...(rng() < 0.5 ? ['p'] : [])]);
    if (!p || p.c.inCheck()) continue;
    const bons = bonsCoups('fourchette', p.fen);
    if (bons.length >= 1 && bons.length <= 2 && bons.every((m) => m.piece === 'n')) return { type: 'coup', special: 'fourchette', fen: p.fen };
  }
  return null;
}
function exEstCloue(rng) {
  const veut = rng() < 0.5;
  for (let i = 0; i < 3000; i++) {
    const p = avecRois(rng, [rng.pick(['N', 'B', 'R']), rng.pick(['r', 'b', 'q']), ...(rng() < 0.5 ? ['p'] : [])]);
    if (!p || p.c.inCheck()) continue;
    const sq = piecesDe(p.c, 'w')[0]?.square;
    if (!sq) continue;
    const cloue = piecesDe(p.c, 'b').some((x) => clouage(p.c, x.square) === sq);
    const bloque = p.c.moves({ square: sq }).length === 0;
    if (cloue !== veut || bloque !== veut) continue;
    return { type: 'choix', fen: p.fen, cible: sq, question: ['Ta pièce entourée peut-elle bouger ?', 'Can your circled piece move?'], options: [['Oui', 'Yes'], ['Non : elle est clouée', 'No: it’s pinned']], bonne: veut ? 1 : 0, raison: veut ? ['Elle est entre une pièce noire et ton roi : si elle bougeait, ton roi serait en échec.', 'It stands between a black piece and your king: if it moved, your king would be in check.'] : ['Rien ne la cloue à ton roi : elle peut bouger.', 'Nothing pins it to your king: it can move.'] };
  }
  return null;
}
// Clouer : la pièce blanche se place pour viser le roi noir à travers une pièce noire (sans donner échec).
function exClouer(rng) {
  for (let i = 0; i < 4000; i++) {
    const p = avecRois(rng, [rng.pick(['B', 'R', 'Q']), rng.pick(['n', 'b', 'r']), ...(rng() < 0.5 ? ['p'] : [])]);
    if (!p || p.c.inCheck()) continue;
    if (piecesDe(p.c, 'w').some((x) => clouage(p.c, x.square))) continue; // pas déjà cloué
    const bons = bonsCoups('cloue', p.fen);
    if (bons.length >= 1 && bons.length <= 3) return { type: 'coup', special: 'cloue', fen: p.fen };
  }
  return null;
}
// Mat du couloir : le roi noir enfermé derrière ses propres pions.
function exCouloir(rng) {
  for (let i = 0; i < 2000; i++) {
    const f = 1 + Math.floor(rng() * 6);
    const kn = `${FILES[f]}8`;
    const pieces = { [kn]: 'k', [`${FILES[f - 1]}7`]: 'p', [`${FILES[f]}7`]: 'p', [`${FILES[f + 1]}7`]: 'p' };
    const p = avecRois(rng, [rng.pick(['R', 'Q']), ...(rng() < 0.4 ? ['R'] : []), ...(rng() < 0.4 ? [rng.pick(['b', 'n'])] : [])], { rk: kn });
    if (!p) continue;
    const tout = { ...p.pieces };
    for (const [sq, t] of Object.entries(pieces)) { if (tout[sq] && sq !== kn) { tout.x = 1; break; } tout[sq] = t; }
    if (tout.x) continue;
    const fen = fenDe(tout);
    const c = vraie(fen);
    if (!c || c.inCheck() || vraie(fen.replace(' w ', ' b '))?.inCheck()) continue;
    const mats = bonsCoups('mat', fen);
    if (mats.length >= 1 && mats.length <= 2 && mats.every((m) => m.to[1] === '8')) return { type: 'coup', special: 'mat', fen };
  }
  return null;
}
// Mat de l'escalier en un coup : le roi noir au bord ; une tour garde la rangée juste devant lui, l'autre (sur
// une autre rangée et une autre colonne) monte sur le bord : échec et mat. Le roi blanc reste loin.
const SYMETRIES = [(f, r) => [f, r], (f, r) => [7 - f, r], (f, r) => [f, 7 - r], (f, r) => [7 - f, 7 - r], (f, r) => [r, f], (f, r) => [7 - r, f], (f, r) => [r, 7 - f], (f, r) => [7 - r, 7 - f]];
function exEscalier(rng) {
  for (let i = 0; i < 3000; i++) {
    const kf = Math.floor(rng() * 8);
    const loin = [0, 1, 2, 3, 4, 5, 6, 7].filter((f) => Math.abs(f - kf) >= 2);
    const garde = rng.pick(loin);
    const monte = rng.pick(loin.filter((f) => f !== garde));
    const rangMonte = Math.floor(rng() * 5); // rangées 1 à 5
    const kb = [Math.floor(rng() * 8), Math.floor(rng() * 3)]; // roi blanc loin (rangées 1 à 3)
    const sym = rng.pick(SYMETRIES);
    const cas = ([f, r]) => { const [x, y] = sym(f, r); return `${FILES[x]}${y + 1}`; };
    const pieces = { [cas([kf, 7])]: 'k', [cas([garde, 6])]: 'R', [cas([monte, rangMonte])]: 'R' };
    if (pieces[cas(kb)]) continue;
    pieces[cas(kb)] = 'K';
    if (Object.keys(pieces).length !== 4) continue;
    const fen = fenDe(pieces);
    const c = vraie(fen);
    if (!c || c.inCheck() || vraie(fen.replace(' w ', ' b '))?.inCheck()) continue;
    const mats = bonsCoups('mat', fen);
    const bord = cas([monte, 7]);
    if (mats.length === 1 && mats[0].from === cas([monte, rangMonte]) && mats[0].to === bord) return { type: 'coup', special: 'mat', fen, aide: 'escalier' };
  }
  return null;
}

COURS[5] = [
  {
    id: 'fourchette', titre: ['La fourchette', 'The fork'], sous: ['Attaquer deux pièces d’un coup', 'Attacking two pieces at once'],
    explication: [
      { texte: ['Une fourchette, c’est une pièce qui attaque deux pièces adverses en même temps. L’adversaire ne peut en sauver qu’une ! Ici, le cavalier va en c7.', 'A fork is one piece attacking two enemy pieces at once. Your opponent can only save one! Here the knight goes to c7.'], fen: 'r3k3/8/8/1N6/8/8/8/4K3 w - - 0 1', fleches: [{ from: 'b5', to: 'c7' }] },
      { texte: ['Le cavalier attaque le roi (échec) et la tour. Le roi doit bouger… et le cavalier prend la tour.', 'The knight attacks the king (check) and the rook. The king has to move… and the knight takes the rook.'], fen: 'r3k3/2N5/8/8/8/8/8/4K3 b - - 0 1' },
    ],
    memo: [['Fourchette = une pièce attaque deux cibles.', 'Fork = one piece attacks two targets.'], ['Le cavalier est le roi des fourchettes.', 'The knight is the king of forks.'], ['Le meilleur : un échec + une pièce.', 'Best of all: a check + a piece.']],
    exercices: (rng) => R(6, () => exFourchette(rng)),
  },
  {
    id: 'clouage', titre: ['Le clouage', 'The pin'], sous: ['Une pièce qui ne peut plus bouger', 'A piece that can’t move'],
    explication: [
      { texte: ['Le fou b5 vise le cavalier c6, et derrière lui le roi. Si le cavalier bougeait, le roi serait en échec : il est « cloué », il ne peut pas bouger.', 'The bishop on b5 targets the knight on c6, with the king behind it. If the knight moved, the king would be in check: it is “pinned” and can’t move.'], fen: 'r3k3/8/2n5/1B6/8/8/8/4K3 b - - 0 1', fleches: [{ from: 'b5', to: 'e8' }] },
      { texte: ['Une pièce clouée ne peut pas quitter sa ligne : elle défend mal les autres pièces, et on peut l’attaquer encore, elle ne s’enfuira pas. Cloue avec un fou, une tour ou une dame.', 'A pinned piece can’t leave its line: it defends the other pieces badly, and you can attack it again, it won’t run away. Pin with a bishop, a rook or a queen.'], fen: 'r3k3/8/2n5/1B6/8/8/8/4K3 b - - 0 1' },
    ],
    memo: [['Clouage = une pièce bloquée devant son roi.', 'Pin = a piece stuck in front of its king.'], ['Elle ne peut pas bouger (sinon échec).', 'It can’t move (or it’s check).'], ['Fou, tour et dame peuvent clouer.', 'Bishops, rooks and queens can pin.']],
    exercices: (rng) => [...R(3, () => exEstCloue(rng)), ...R(3, () => exClouer(rng))],
  },
  {
    id: 'couloir', titre: ['Le mat du couloir', 'The back-rank mate'], sous: ['Le roi enfermé par ses pions', 'The king boxed in by its pawns'],
    explication: [
      { texte: ['Le roi noir est derrière ses trois pions : il n’a aucune case pour fuir. Une tour sur la dernière rangée fait mat !', 'The black king is behind its three pawns: it has no square to run to. A rook on the back rank gives mate!'], fen: '6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1', fleches: [{ from: 'a1', to: 'a8' }] },
      { texte: ['Pense aussi à ton roi : un pion avancé devant lui lui donne une case pour respirer.', 'Think of your own king too: one pawn pushed in front of it gives it room to breathe.'], fen: '6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1', fleches: [{ from: 'h2', to: 'h3' }] },
    ],
    memo: [['Roi derrière ses pions = danger sur la dernière rangée.', 'King behind its pawns = danger on the back rank.'], ['Une tour ou une dame y fait mat.', 'A rook or queen mates there.'], ['Donne une case de fuite à ton roi.', 'Give your own king an escape square.']],
    exercices: (rng) => R(6, () => exCouloir(rng)),
  },
  {
    id: 'escalier', titre: ['Le mat de l’escalier', 'The ladder mate'], sous: ['Deux tours qui montent', 'Two rooks climbing'],
    explication: [
      { texte: ['Avec deux tours, c’est facile : une tour garde une rangée, l’autre donne échec sur la rangée suivante. Ici, la tour a6 garde la 6e rangée ; la tour h1 monte en h7 et donne échec : le roi doit reculer sur la 8e rangée.', 'With two rooks it’s easy: one rook guards a row, the other gives check on the next one. Here the a6 rook guards the 6th row; the h1 rook goes up to h7 with check: the king must step back to the 8th row.'], fen: '8/3k4/R7/8/8/8/8/6KR w - - 0 1', fleches: [{ from: 'h1', to: 'h7' }] },
      { texte: ['Le roi noir a reculé en d8. Maintenant la tour h7 garde la 7e rangée, et la tour a6 monte en a8 : échec et mat ! Les deux tours restent loin du roi : il ne peut pas les prendre.', 'The black king stepped back to d8. Now the h7 rook guards the 7th row, and the a6 rook goes up to a8: checkmate! Both rooks stay far from the king, so it can’t take them.'], fen: '3k4/7R/R7/8/8/8/8/6K1 w - - 0 1', fleches: [{ from: 'a6', to: 'a8' }] },
    ],
    memo: [['Une tour garde, l’autre donne échec.', 'One rook guards, the other checks.'], ['Elles avancent à tour de rôle.', 'They take turns moving up.'], ['Garde-les loin du roi adverse.', 'Keep them away from the enemy king.']],
    exercices: (rng) => R(6, () => exEscalier(rng)),
  },
  {
    id: 'melange', titre: ['Tout ensemble', 'All together'], sous: ['Fourchettes, clouages, mats', 'Forks, pins, mates'],
    explication: [
      { texte: ['Dernier cours ! À chaque coup, cherche : un échec et mat ? une fourchette ? un clouage ? une pièce gratuite ?', 'Last lesson! Every move, look for: a checkmate? a fork? a pin? a free piece?'], fen: 'r3k3/8/8/1N6/8/8/8/4K3 w - - 0 1' },
    ],
    memo: [['Mat d’abord.', 'Mate first.'], ['Puis les fourchettes et les clouages.', 'Then forks and pins.'], ['Et jamais de pièce donnée.', 'And never give a piece away.']],
    exercices: (rng) => [exMatEn1(rng), exFourchette(rng), exClouer(rng), exCouloir(rng), exGratuite(rng), exEscalier(rng)],
  },
];

// Épreuve du monde 5 : mat de l'escalier avec deux tours contre le roi seul de l'ordinateur.
export const ESCALIER_FEN = '8/8/8/3k4/8/8/8/R3K2R w - - 0 1';
export const ESCALIER_COUPS = 40;
export const issueEscalier = (fen, coups) => (coups >= ESCALIER_COUPS && !new Chess(fen).isCheckmate() ? 'n' : issueDame(fen, 0));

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
  try {
    const d = JSON.parse(store?.getItem(KEY) || 'null');
    if (!d || typeof d !== 'object') return vide();
    const cours = { ...(d.cours || {}) };
    // Le roque et la prise en passant sont passés du monde 1 au monde 2 (19 déc.) : on garde les étoiles.
    for (const id of ['roque', 'passant']) if (cours[`1:${id}`] && !cours[`2:${id}`]) { cours[`2:${id}`] = cours[`1:${id}`]; delete cours[`1:${id}`]; }
    return { ...vide(), ...d, cours, examens: d.examens || {} };
  } catch { return vide(); }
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

// ---------- « Monde N sans faute » dans la routine du jour (après les 5 mondes) ----------
// Un monde par jour, dans l'ordre : 10 exercices mélangés de ses cours, sans aide, tous réussis. Réussi = le monde
// quitte la routine (le lendemain, c'est le suivant) ; raté = il revient (on peut retenter le jour même).
export const SANS_FAUTE_TAILLE = 10;
export const sansFauteDe = (monde, graine = 0) => examenDe(monde, `sf${graine}`).slice(0, SANS_FAUTE_TAILLE);
// Monde du jour : le premier pas encore réussi sans faute avant aujourd'hui ({ monde, fait }) ; null s'il n'y en a plus.
export function mondeSansFaute(d, date = jourLocal()) {
  if (!d?.fini) return null;
  const sf = d.sansFaute || {};
  for (const m of MONDES) {
    if (!sf[m.n]) return { monde: m.n, fait: false };
    if (sf[m.n] === date) return { monde: m.n, fait: true };
  }
  return null;
}
export function noterSansFaute(d, monde, ok, date = jourLocal()) {
  return ok ? { ...d, sansFaute: { ...(d.sansFaute || {}), [monde]: (d.sansFaute || {})[monde] || date } } : d;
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
  if (!c.moves().length) {
    // Le camp au trait est bloqué (audit 24 déc.) : si l'autre camp peut encore avancer, il gagne ; sinon, nulle.
    const p = fen.split(' '); p[1] = p[1] === 'w' ? 'b' : 'w'; p[3] = '-';
    if (!partie(p.join(' ')).moves().length) return 'n';
    return c.turn() === 'w' ? 'd' : 'v';
  }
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
