// Cours d'ouverture (logique pure, testée sans navigateur).
// - noms d'ouverture : nom officiel (base CC0 lichess-org/chess-openings) + traduction française ;
// - commentaires des coups : uniquement des faits vérifiés par chess.js (développement, centre,
//   roque, prise, échec, attaque, clouage). Aucune intention stratégique n'est inventée : les
//   plans viennent du texte rédigé de la fiche.
import { Chess } from '../vendor/chess.js';
import { sanFr } from './analysis.js';
import { langue } from './i18n.js';

const HEADS = [
  // Audit du 24 déc. : noms les plus vus dans les leçons, restés à moitié en anglais.
  ['Two Knights Defense', 'Défense des deux Cavaliers'],
  ['Four Knights Game', 'Partie des quatre Cavaliers'],
  ['Nimzo-Indian Defense', 'Défense nimzo-indienne'],
  ["Queen's Indian Defense", 'Défense ouest-indienne'],
  ['English Defense', 'Défense anglaise'],
  ["Petrov's Defense", 'Défense Petrov'],
  ['Latvian Gambit Accepted', 'Gambit letton accepté'],
  ['Latvian Gambit', 'Gambit letton'],
  ['Benko Gambit Declined', 'Gambit Benko refusé'],
  ['Open', 'Variante ouverte'],
  ['Normal', 'Normale'],
  ['French Variation', 'Variante française'],
  ['Knight Attack', 'Attaque du Cavalier'],
  ['Knight Defense', 'Défense du Cavalier'],
  ['Knight Variation', 'Variante du Cavalier'],
  ["Modern Bishop's Opening", 'Ouverture du Fou moderne'],
  ['Modern Steinitz Defense', 'Défense Steinitz moderne'],
  ['Steinitz Deferred', 'Steinitz différée'],
  ['Center Attack', 'Attaque du centre'],
  ['Classical Attack', 'Attaque classique'],
  ['Bishop Check Line', 'Ligne de l’échec du Fou'],
  ['Bishop Sacrifice Line', 'Ligne du sacrifice du Fou'],
  ['Fianchetto Attack', 'Attaque en fianchetto'],
  ['Fianchetto Defense', 'Défense en fianchetto'],
  ['Classical Fianchetto', 'Fianchetto classique'],
  ['Classical Main Line', 'Ligne principale classique'],
  ['Modern Main Line', 'Ligne principale moderne'],
  ['Open System', 'Système ouvert'],
  ['Symmetrical Line', 'Ligne symétrique'],
  ['Ultra-Symmetrical Variation', 'Variante ultra-symétrique'],
  ['Three Knights', 'Trois Cavaliers'],
  ['Spanish Variation', 'Variante espagnole'],
  ['Double Spanish', 'Double espagnole'],
  ['Scotch Variation', 'Variante écossaise'],
  ['Scotch Variation Accepted', 'Variante écossaise acceptée'],
  ['Italian Four Knights Variation', 'Variante italienne des quatre Cavaliers'],
  ['Italian Variation', 'Variante italienne'],
  ['Center Formation', 'Formation au centre'],
  ['Wayward Queen Attack', 'Attaque de la Dame vagabonde'],
  ['Paulsen Attack Variation', 'Variante de l’attaque Paulsen'],
  ['Pawn Return Variation', 'Variante du pion rendu'],
  ['Big Center Variation', 'Variante du grand centre'],
  ['Four Knights System', 'Système des quatre Cavaliers'],
  ['Open Variation', 'Variante ouverte'],
  ['Open Defense', 'Défense ouverte'],
  ['Hedgehog Variation', 'Variante du hérisson'],
  ['Modern Sharp Variation', 'Variante moderne tranchante'],
  ['Reversed Spanish', 'Espagnole inversée'],
  ['St. Petersburg Variation', 'Variante de Saint-Pétersbourg'],
  ['Delayed Alapin Variation', 'Variante Alapin retardée'],
  ['Double Gambit Accepted', 'Double gambit accepté'],
  ['Semi-Meran Variation', 'Variante semi-Meran'],
  ['Semi-Leningrad Variation', 'Variante semi-Leningrad'],
  ['Quiet Line', 'Ligne calme'],
  ['Bishop Attack', 'Attaque du Fou'],
  ['Polish Gambit', 'Gambit polonais'],
  ['Swiss Gambit', 'Gambit suisse'],
  ['French Benoni', 'Benoni française'],
  ["King's Indian System", 'Système est-indien'],
  ["Knight's Tour Variation", 'Variante du tour du Cavalier'],
  ['Mujannah Formation', 'Formation Mujannah'],
  ['Double Duck Formation', 'Formation du double canard'],
  ['Classical', 'Classique'],
  ['Normal Attack', 'Attaque normale'],
  ['Anglo-Dutch Defense', 'Défense anglo-hollandaise'],
  ['Dutch System', 'Système hollandais'],
  ['English Hybrid', 'Hybride anglaise'],
  ['Panov Transfer', 'Transfert Panov'],
  ['Botvinnik System Reversed', 'Système Botvinnik inversé'],
  // Noms rencontrés dans « Je découvre » (2026-12).
  ['Three Knights Opening', 'Partie des trois Cavaliers'],
  ['Center Game Accepted', 'Partie du centre acceptée'],
  ['Center Game', 'Partie du centre'],
  ["King's Gambit Accepted", 'Gambit du Roi accepté'],
  ["King's Gambit", 'Gambit du Roi'],
  ["King's Knight's Gambit", 'Gambit du Cavalier du Roi'],
  ['Scandinavian Defense', 'Défense scandinave'],
  ['French Defense', 'Défense française'],
  ['Dutch Defense', 'Défense hollandaise'],
  ["Queen's Knight", 'Cavalier Dame'],
  ['Two Pawns Attack', 'Attaque des deux pions'],
  ["King's Knight Variation", 'Variante du Cavalier Roi'],
  ['Knights Variation', 'Variante des Cavaliers'],
  ['Spielmann-Indian', 'Spielmann-indienne'],
  ['Benoni-Indian Defense', 'Défense Benoni-indienne'],
  ['Kingside Move Order', 'Ordre de coups côté roi'],
  ['East Indian Defense', 'Défense est-indienne'],
  ['Staunton Gambit Accepted', 'Gambit Staunton accepté'],
  ['Old Benoni', 'Ancienne Benoni'],
  ['Three Knights System', 'Système des trois Cavaliers'],
  ['Two Knights', 'Deux Cavaliers'],
  ['Anglo-Scandinavian Defense', 'Défense anglo-scandinave'],
  ['Anglo-Indian Defense', 'Défense anglo-indienne'],
  ['Hedgehog System', 'Système du hérisson'],
  ["Queen's Gambit Declined", 'Gambit Dame refusé'],
  ["Queen's Gambit Accepted", 'Gambit Dame accepté'],
  ["Queen's Gambit", 'Gambit Dame'],
  ["Queen's Pawn Game", 'Partie du pion Dame'],
  ["King's Pawn Game", 'Partie du pion Roi'],
  ['Caro-Kann Defense', 'Défense Caro-Kann'],
  ['Semi-Slav Defense', 'Défense semi-slave'],
  ['Slav Defense', 'Défense slave'],
  ['Tarrasch Defense', 'Défense Tarrasch'],
  ['Englund Gambit', 'Gambit Englund'],
  ['Borg Defense', 'Défense Borg'],
  ['Borg Gambit', 'Gambit Borg'],
  ['Albin Countergambit', 'Contre-gambit Albin'],
  ['Chigorin Defense', 'Défense Tchigorine'],
  ['Baltic Defense', 'Défense balte'],
  ['Marshall Defense', 'Défense Marshall'],
  ['Austrian Defense', 'Défense autrichienne'],
  ['Orthodox Defense', 'Défense orthodoxe'],
  ['Exchange Variation', 'Variante d’échange'],
  ['Advance Variation', 'Variante d’avance'],
  ['Main Line', 'Ligne principale'],
  ['Normal Line', 'Ligne normale'],
  ['Normal Variation', 'Variante normale'],
  ['Normal Defense', 'Défense normale'],
  ['Modern Variation', 'Variante moderne'],
  ['Modern Line', 'Ligne moderne'],
  ['Classical Variation', 'Variante classique'],
  ['Classical Defense', 'Défense classique'],
  ['Classical System', 'Système classique'],
  ['Old Variation', 'Variante ancienne'],
  ['Central Variation', 'Variante centrale'],
  ['Two Knights Variation', 'Variante des deux Cavaliers'],
  ['Two Knights Attack', 'Attaque des deux Cavaliers'],
  ['Three Knights Variation', 'Variante des trois Cavaliers'],
  ['Fianchetto Variation', 'Variante du fianchetto'],
  ["Queen's Knight Variation", 'Variante du Cavalier Dame'],
  ['Positional Variation', 'Variante positionnelle'],
  ['Fantasy Variation', 'Variante Fantaisie'],
  ['Dutch Variation', 'Variante hollandaise'],
  ['Czech Variation', 'Variante tchèque'],
  ['Prague Variation', 'Variante de Prague'],
  ['Moscow Variation', 'Variante de Moscou'],
  ['Carlsbad Variation', 'Variante de Carlsbad'],
  ['Panov Attack', 'Attaque Panov'],
  ['Accelerated Panov Attack', 'Attaque Panov accélérée'],
  ['Polish Defense', 'Défense polonaise'],
  ['Blackmar-Diemer Gambit Accepted', 'Gambit Blackmar-Diemer accepté'],
  ['Spassky Gambit Accepted', 'Gambit Spassky accepté'],
  ['Accelerated Move Order', 'Ordre de coups accéléré'],
  ['Traditional System', 'Système traditionnel'],
  ['Argentinian Gambit', 'Gambit argentin'],
  ['Neo-Orthodox Variation', 'Variante néo-orthodoxe'],
  ['Modern Defense', 'Défense moderne'],
  ['Exchange Line', 'Ligne d’échange'],
  ['Harrwitz Attack', 'Attaque Harrwitz'],
  ['Catalan Opening', 'Ouverture catalane'],
  ['Indian Defense', 'Défense indienne'],
  ['Bogo-Indian Defense', 'Défense bogo-indienne'],
  ['Open Defense', 'Défense ouverte'],
  ['Closed', 'Fermée'],
  ['Closed Variation', 'Variante fermée'],
  ['Traditional Variation', 'Variante traditionnelle'],
  ['Classical Line', 'Ligne classique'],
  ['Retreat Variation', 'Variante du repli'],
  ['Quiet System', 'Système calme'],
  ['Austrian Attack', 'Attaque autrichienne'],
  ['Dragon Formation', 'Formation dragon'],
  ['Four Pawns Attack', 'Attaque des quatre pions'],
  ['Scandinavian Variation', 'Variante scandinave'],
  ['Sicilian Defense', 'Défense sicilienne'],
  ['Scotch Game', 'Partie écossaise'],
  ['Scotch Gambit', 'Gambit écossais'],
  ['Italian Game', 'Partie italienne'],
  ['Ruy Lopez', 'Partie espagnole'],
  ["King's Knight Opening", 'Ouverture du Cavalier du Roi'],
  ['English Opening', 'Ouverture anglaise'],
  ['Zukertort Opening', 'Ouverture Zukertort'],
  ['Réti Opening', 'Ouverture Réti'],
  ["King's Indian Defense", 'Défense indienne du Roi'],
  ["King's Indian Attack", 'Attaque est-indienne'],
  ['Grünfeld Defense', 'Défense Grünfeld'],
  ['Neo-Grünfeld Defense', 'Défense néo-Grünfeld'],
  ['Modern Variations', 'Variantes modernes'],
  ['English Attack', 'Attaque anglaise'],
  ['Traditional Line', 'Ligne traditionnelle'],
  ['Yugoslav Attack', 'Attaque yougoslave'],
  ['Yugoslav Variation', 'Variante yougoslave'],
  ['Early Deviations', 'Déviations précoces'],
  ['Old Line', 'Ligne ancienne'],
  ['Flank Variation', 'Variante de l’aile'],
  ['Russian Variation', 'Variante russe'],
  ['Hungarian Variation', 'Variante hongroise'],
  ['Modern Exchange Variation', 'Variante d’échange moderne'],
  ['Delayed Exchange Variation', 'Variante d’échange retardée'],
  ['Reversed Tarrasch', 'Tarrasch inversée'],
  ['West Indian Defense', 'Défense ouest-indienne'],
  ['Immediate Fianchetto', 'Fianchetto immédiat'],
  ["King's English Variation", 'Variante anglaise du Roi'],
  ['Reversed Sicilian', 'Sicilienne inversée'],
  ['Reversed Dragon', 'Dragon inversé'],
  ['Reversed Closed Sicilian', 'Sicilienne fermée inversée'],
  ['Closed System', 'Système fermé'],
  ['Full Symmetry', 'Symétrie complète'],
  ['Four Knights Variation', 'Variante des quatre Cavaliers'],
  ['Fianchetto Line', 'Ligne du fianchetto'],
  ['with Nb6', 'avec …Cb6'],
  ['Anglo-Slav Variation', 'Variante anglo-slave'],
  ['London Defensive System', 'Système défensif londonien'],
  ['London System', 'Système de Londres'],
  ['Accelerated London System', 'Système de Londres accéléré'],
  ['Steinitz Countergambit', 'Contre-gambit Steinitz'],
  ['Steinitz Countergambit Accepted', 'Contre-gambit Steinitz accepté'],
  ['Symmetrical Variation', 'Variante symétrique'],
  ['Colle System', 'Système Colle'],
  ['Anti-Colle', 'Anti-Colle'],
  ['Nimzo-Larsen Attack', 'Attaque Nimzo-Larsen'],
  ['Counterthrust Variation', 'Variante du contre-coup'],
  ['Vienna Game', 'Partie viennoise'],
  ['Vienna Gambit', 'Gambit viennois'],
  ["Bishop's Opening", 'Ouverture du Fou'],
  ['Vienna Hybrid', 'Hybride viennoise'],
  ['Smith-Morra Gambit', 'Gambit Smith-Morra'],
  ['Smith-Morra Gambit Accepted', 'Gambit Smith-Morra accepté'],
  ['Smith-Morra Gambit Declined', 'Gambit Smith-Morra refusé'],
  ['Smith-Morra Declined', 'Smith-Morra refusé'],
  ['Scheveningen Formation', 'Formation Scheveningen'],
  ['Siberian Variation', 'Variante sibérienne'],
  ['Siberian Trap', 'Piège sibérien'],
  ['Paulsen Formation', 'Formation Paulsen'],
  ['Alapin Formation', 'Formation Alapin'],
  ['Scandinavian Formation', 'Formation scandinave'],
  ['Push Variation', 'Variante de l’avance'],
  ['Central Exchange', 'Échange central'],
  ['Lion Variation', 'Variante du Lion'],
  ["King's Pawn Line", 'Ligne du pion Roi'],
  ['Pawn Storm Variation', 'Variante de l’assaut de pions'],
  ['Benko Gambit Accepted', 'Gambit Benko accepté'],
  ['Fully Accepted Variation', 'Variante entièrement acceptée'],
  ['King Walk Variation', 'Variante de la marche du Roi'],
  ['Anti-Nimzo-Indian', 'Anti-Nimzo-indienne'],
  ['Anti-Benoni Variation', 'Variante anti-Benoni'],
  ['Yugoslav', 'Yougoslave'],
];
const GENERIC = [
  [/^(.+) Gambit Accepted$/, 'Gambit $1 accepté'],
  [/^(.+) Gambit Declined$/, 'Gambit $1 refusé'],
  [/^(.+) Counterattack$/, 'Contre-attaque $1'],
  [/^(.+) Formation$/, 'Formation $1'],
  [/^(.+) Opening$/, 'Ouverture $1'],
  [/^(.+) Game$/, 'Partie $1'],
  [/^with (.+)$/, 'avec $1'],
  [/^(.+) Variation$/, 'Variante $1'],
  [/^(.+) Attack$/, 'Attaque $1'],
  [/^(.+) Defense$/, 'Défense $1'],
  [/^(.+) Countergambit$/, 'Contre-gambit $1'],
  [/^(.+) Gambit$/, 'Gambit $1'],
  [/^(.+) System$/, 'Système $1'],
  [/^(.+) Line$/, 'Ligne $1'],
  [/^(.+) Trap$/, 'Piège $1'],
];

// « Queen's Gambit Declined: Orthodox Defense, Main Line » → « Gambit Dame refusé : Défense orthodoxe, ligne principale »
export function nomFr(name) {
  if (!name) return '';
  if (langue() === 'en') return name; // version anglaise : nom officiel de la base (anglais)
  const parts = name.split(/(: |, )/);
  return parts.map((p, i) => {
    if (p === ': ' || p === ', ') return p === ': ' ? ' : ' : ', ';
    const head = HEADS.find(([en]) => en === p);
    let fr = head ? head[1] : null;
    if (!fr) for (const [re, rep] of GENERIC) if (re.test(p)) { fr = p.replace(re, rep); break; }
    // « Anderssen's Opening » → « Ouverture Anderssen » (le « 's » anglais ne se dit pas en français).
    fr = (fr || p).replace(/\b(?!King|Queen|Bishop|Knight|Pawn)([A-Z][\p{L}-]+)'s\b/gu, '$1');
    fr = fr.replace(/\b([KQRBN])([a-h]?[1-8]?x?[a-h][1-8])\b/g, (m) => sanFr(m));
    // Après une virgule, minuscule seulement pour un mot ordinaire (« variante », « attaque »…), pas pour un nom propre.
    const ordinaire = /^(Variante|Attaque|Défense|Contre-|Gambit|Système|Ligne|Piège|Formation|Ouverture|Partie|Double|Normale|Trois|Steinitz différée|Fianchetto|Espagnole|Classique|Hybride|Transfert)/.test(fr);
    return i > 0 && parts[i - 1] === ', ' && ordinaire ? fr[0].toLowerCase() + fr.slice(1) : fr;
  }).join('');
}

const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };
const NOM = { p: 'pion', n: 'Cavalier', b: 'Fou', r: 'Tour', q: 'Dame', k: 'Roi' };
const LE = { p: 'le pion', n: 'le Cavalier', b: 'le Fou', r: 'la Tour', q: 'la Dame', k: 'le Roi' };
const CENTRE = ['d4', 'e4', 'd5', 'e5'];
const DIRS = { b: [[1, 1], [1, -1], [-1, 1], [-1, -1]], r: [[1, 0], [-1, 0], [0, 1], [0, -1]] };
DIRS.q = [...DIRS.b, ...DIRS.r];

const sq = (f, r) => (f >= 0 && f < 8 && r >= 0 && r < 8 ? 'abcdefgh'[f] + (r + 1) : null);
const fr = (s) => [s.charCodeAt(0) - 97, Number(s[1]) - 1];

// Clouage : une pièce adverse attaquée par la pièce jouée, avec derrière elle (même ligne)
// une pièce adverse de plus grande valeur.
function clouages(c, m) {
  const out = [];
  for (const [df, dr] of DIRS[m.piece] || []) {
    let [f, r] = fr(m.to);
    let first = null;
    for (;;) {
      f += df; r += dr;
      const s = sq(f, r);
      if (!s) break;
      const p = c.get(s);
      if (!p) continue;
      if (p.color === m.color) break;
      if (!first) { first = { ...p, square: s }; continue; }
      // Clouage utile seulement : pièce (pas un pion) clouée, ou pion cloué sur la Dame / le Roi.
      if (VAL[p.type] > VAL[first.type] && (first.type !== 'p' || p.type === 'q' || p.type === 'k')) out.push({ cloue: first, derriere: { ...p, square: s } });
      break;
    }
  }
  return out;
}

// Textes des commentaires, en français et en anglais (langue de l'interface).
const LE_EN = { p: 'the pawn', n: 'the knight', b: 'the bishop', r: 'the rook', q: 'the queen', k: 'the king' };
const NOM_EN = { p: 'pawn', n: 'Knight', b: 'Bishop', r: 'Rook', q: 'Queen', k: 'King' };
const TXT = {
  fr: {
    grandRoque: 'Grand roque : le Roi part à l’abri de l’autre côté et la Tour rejoint le centre.',
    petitRoque: 'Petit roque : le Roi est à l’abri et la Tour entre en jeu.',
    prend: (p, sq, ep) => `Prend ${LE[p]} en ${sq}${ep ? ' (prise en passant)' : ''}.`,
    promotion: (p) => `Promotion en ${NOM[p]}.`,
    centre: (sq) => `Pion au centre en ${sq} : il occupe et contrôle les cases centrales.`,
    developpement: (p, sq) => `Développement : ${LE[p]} quitte sa case de départ pour ${sq}.`,
    dameTot: 'La Dame sort tôt : elle peut devenir une cible pour les pièces adverses.',
    tension: (sq) => `Attaque le pion en ${sq} : tension au centre.`,
    attaque: (l) => `Attaque ${l.map(([p, sq]) => `${LE[p]} en ${sq}`).join(' et ')}.`,
    cloue: (a, sa, b, sb) => `Cloue ${LE[a]} en ${sa} sur ${LE[b]} en ${sb}.`,
    mat: 'Échec et mat !',
    echec: 'Donne échec.',
    pion: (f, t) => `Coup de pion ${f}-${t}.`,
    piece: (p, f, t) => `${NOM[p]} de ${f} vers ${t}.`,
    moteur: '🤖 Suite conseillée par Stockfish au-delà de la fiche (meilleur coup du moteur, pas une théorie publiée).',
  },
  en: {
    grandRoque: 'Queenside castling: the king goes to safety on the other side and the rook joins the centre.',
    petitRoque: 'Kingside castling: the king is safe and the rook comes into play.',
    prend: (p, sq, ep) => `Takes ${LE_EN[p]} on ${sq}${ep ? ' (en passant)' : ''}.`,
    promotion: (p) => `Promotes to a ${NOM_EN[p]}.`,
    centre: (sq) => `Pawn to the centre on ${sq}: it occupies and controls the central squares.`,
    developpement: (p, sq) => `Development: ${LE_EN[p]} leaves its starting square for ${sq}.`,
    dameTot: 'The queen comes out early: it can become a target for the opponent’s pieces.',
    tension: (sq) => `Attacks the pawn on ${sq}: tension in the centre.`,
    attaque: (l) => `Attacks ${l.map(([p, sq]) => `${LE_EN[p]} on ${sq}`).join(' and ')}.`,
    cloue: (a, sa, b, sb) => `Pins ${LE_EN[a]} on ${sa} to ${LE_EN[b]} on ${sb}.`,
    mat: 'Checkmate!',
    echec: 'Gives check.',
    pion: (f, t) => `Pawn move ${f}-${t}.`,
    piece: (p, f, t) => `${NOM_EN[p]} from ${f} to ${t}.`,
    moteur: '🤖 Continuation suggested by Stockfish beyond the line (engine’s best move, not published theory).',
  },
};

// Commentaires factuels d'un coup joué depuis `fen`.
export function commentaires(fen, san, l = langue()) {
  const T = TXT[l] || TXT.fr;
  const c = new Chess(fen);
  const m = c.move(san);
  const out = [];
  if (m.san.startsWith('O-O')) out.push(m.san.startsWith('O-O-O') ? T.grandRoque : T.petitRoque);
  if (m.captured) out.push(T.prend(m.captured, m.to, m.isEnPassant()));
  if (m.promotion) out.push(T.promotion(m.promotion));
  if (m.piece === 'p' && !m.captured && CENTRE.includes(m.to)) out.push(T.centre(m.to));
  if ((m.piece === 'n' || m.piece === 'b') && (m.from[1] === '1' || m.from[1] === '8')) out.push(T.developpement(m.piece, m.to));
  if (m.piece === 'q' && c.history().length <= 12 && !m.captured) out.push(T.dameTot);
  // Pièces adverses attaquées par la pièce jouée (pions compris pour la tension centrale).
  const cibles = [];
  for (const row of c.board()) for (const p of row) {
    if (!p || p.color === m.color || p.type === 'k') continue;
    if (c.attackers(p.square, m.color).includes(m.to)) cibles.push(p);
  }
  if (m.piece === 'p' && cibles.some((p) => p.type === 'p')) {
    out.push(T.tension(cibles.find((p) => p.type === 'p').square));
  } else if (cibles.some((p) => p.type !== 'p')) {
    out.push(T.attaque(cibles.filter((p) => p.type !== 'p').map((p) => [p.type, p.square])));
  }
  for (const k of clouages(c, m)) out.push(T.cloue(k.cloue.type, k.cloue.square, k.derriere.type, k.derriere.square));
  if (m.san.endsWith('#')) out.push(T.mat);
  else if (m.san.endsWith('+')) out.push(T.echec);
  if (!out.length) out.push(m.piece === 'p' ? T.pion(m.from, m.to) : T.piece(m.piece, m.from, m.to));
  return out;
}

// Étapes d'une leçon : chaque demi-coup de la fiche, qui le joue, commentaires et nom atteint.
// « À ton avis, quel coup ici ? » : le coup de la ligne + 2 autres coups légaux, dans un ordre mélangé mais
// stable (même position → même ordre). Les autres coups ne sont jamais jugés : ce sont « d'autres idées », et
// l'appli dit seulement que, dans cette ligne, on joue le coup de la fiche. D'abord des coups qui ont une
// explication pour cette position (autres fiches du répertoire), puis des coups naturels (développement d'une
// pièce mineure, poussée d'un pion central, roque) ; jamais une prise du Roi ni un coup du même départ-arrivée.
export function choixDevinette(fen, bonUci, autresExpliques = []) {
  const c = new Chess(fen);
  const legaux = c.moves({ verbose: true });
  const graine = [...fen].reduce((h, ch) => (Math.imul(h, 31) + ch.charCodeAt(0)) >>> 0, 7);
  const melange = (arr) => arr.map((m, i) => ({ m, k: (Math.imul(graine ^ (i + 1), 2654435761) >>> 0) })).sort((a, b) => a.k - b.k).map((x) => x.m);
  const naturel = (m) => (m.piece === 'n' || m.piece === 'b') && !m.captured ? 3
    : m.piece === 'p' && 'cdef'.includes(m.from[0]) && !m.captured ? 2
      : m.san.startsWith('O-O') ? 2 : m.piece === 'k' || m.piece === 'q' ? 0 : 1;
  const pris = new Set([bonUci]);
  const out = [];
  for (const u of autresExpliques) {
    const m = legaux.find((x) => x.lan === u);
    if (m && !pris.has(u) && out.length < 2) { pris.add(u); out.push(m); }
  }
  // Cases centrales d'abord (un Cavalier en c3 plutôt qu'en a3) : des propositions crédibles.
  const centre = (sq) => 7 - Math.abs('abcdefgh'.indexOf(sq[0]) - 3.5) - Math.abs(Number(sq[1]) - 4.5);
  const note = (m) => naturel(m) * 10 + centre(m.to);
  for (const m of melange(legaux).sort((a, b) => note(b) - note(a))) {
    if (out.length >= 2) break;
    if (!pris.has(m.lan)) { pris.add(m.lan); out.push(m); }
  }
  const bon = legaux.find((x) => x.lan === bonUci);
  if (!bon) return [];
  return melange([bon, ...out]).map((m) => ({ uci: m.lan, san: m.san, sanFr: sanFr(m.san), bon: m.lan === bonUci }));
}

export function lessonSteps(entry, color, { complet = false } = {}) {
  const c = new Chess();
  const noms = new Map((entry.noms || []).map((n) => [n.ply, n]));
  const sans = complet && entry.suite ? entry.san.concat(entry.suite.san) : entry.san;
  const ucis = complet && entry.suite ? entry.uci.concat(entry.suite.uci) : entry.uci;
  return sans.map((san, i) => {
    const moteur = i >= entry.san.length;
    const fen = c.fen();
    const no = `${Math.floor(i / 2) + 1}${i % 2 ? '…' : '.'}`;
    const step = {
      ply: i, san, sanFr: sanFr(san), label: `${no} ${sanFr(san)}`, uci: ucis[i], moteur,
      ours: (i % 2 === 0 ? 'w' : 'b') === color, fen,
      notes: moteur ? [(TXT[langue()] || TXT.fr).moteur, ...commentaires(fen, san)] : commentaires(fen, san),
      nom: noms.has(i) ? { ...noms.get(i), fr: nomFr(noms.get(i).name) } : null,
    };
    c.move(san);
    step.fenAfter = c.fen();
    return step;
  });
}

// Ordre conseillé des leçons : théorie d'abord, par famille, puis pièges et coups loufoques.
// Ordre « les plus jouées d'abord » : fréquence observée dans les données Élite (entry.freq.n),
// les fiches sans donnée ensuite, dans l'ordre conseillé. null si le répertoire n'a aucune donnée.
export function courseOrderFreq(entries, rep) {
  const base = courseOrder(entries, rep);
  if (!base.some((e) => e.freq)) return null;
  return base.map((e, i) => ({ e, i })).sort((a, b) => (b.e.freq?.n ?? -1) - (a.e.freq?.n ?? -1) || a.i - b.i).map((x) => x.e);
}

export function courseOrder(entries, rep) {
  const rank = { theorie: 0, piege: 1, loufoque: 2 };
  const fams = [];
  for (const e of entries) if (e.rep === rep && !fams.includes(e.famille)) fams.push(e.famille);
  return entries.filter((e) => e.rep === rep)
    .map((e, i) => ({ e, i }))
    .sort((a, b) => (rank[a.e.badge] ?? 3) - (rank[b.e.badge] ?? 3) || fams.indexOf(a.e.famille) - fams.indexOf(b.e.famille) || a.i - b.i)
    .map((x) => x.e);
}

// Première phrase d'un texte (piège / punition, « À retenir » de l'écran de fin de leçon) : coupe après
// « . », « ! » ou « ? » suivi d'une majuscule, sans couper « 1.d4 » ni « …Fxb7) ». Phrase trop courte pour se
// comprendre seule (moins de 60 caractères) : les deux premières.
export function premierePhrase(t) {
  const txt = String(t || '');
  const coupe = (x) => x.match(/^(.+?[.!?])\s+(?=[A-ZÀ-ÖØ-Þ])/)?.[1] || null;
  const p1 = coupe(txt);
  if (!p1) return txt;
  if (p1.length >= 60) return p1;
  const reste = txt.slice(p1.length).trim();
  return `${p1} ${coupe(reste) || reste}`;
}
