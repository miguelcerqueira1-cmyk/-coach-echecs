// Parcours débutant 0 → 1200 (logique pure, testée par node:test) : 9 étapes dans l'ordre, chacune
// débloquée par la précédente (ou déjà commencée). Ordre choisi par l'utilisateur le 2026-12-04 : tes ouvertures
// d'abord, puis Mat en 1, Mats de base, Pièce en prise et le reste de la tactique. Étapes « problèmes » : 5 problèmes Lichess du thème terminés, avec ou
// sans aide (erreur, solution affichée : choix de l'utilisateur le 2026-12-03, rien ne doit bloquer) ; « mats de base » : les mats à deux Tours et à la Dame réussis contre
// Stockfish (mat Roi + Tour en bonus) ;
// « tes ouvertures » : ouvertures choisies et une première leçon suivie. Entièrement gratuit.
// Les explications sont des définitions et des conseils de méthode, sans aucun chiffre ni statistique
// (seule la valeur conventionnelle des pièces est citée).
// Données : coach-echecs:parcours-v1 { propose: bool, etapes: { id: { ok, n } } }.

import { langue } from './i18n.js';
const L = (fr, en) => (langue() === 'en' ? en : fr);

export const KEY = 'coach-echecs:parcours-v1';
export const OBJECTIF = 5;
// Mats obligatoires de l'étape « mats de base » ; le mat Roi + Tour est un bonus facultatif (trop dur pour
// beaucoup de débutants, choix de l'utilisateur le 2026-12-03). Chaque mat se joue en Facile / Moyen /
// Difficile : n'importe quel niveau réussi compte.
export const FINALES_PARCOURS = ['escalier', 'dame'];
export const FINALES_BONUS = ['tour', 'mat-ou-pat']; // « Mat ou pat ? » : le piège du pat, juste après les mats de base

export const ETAPES = [
  { id: 'ouvertures', type: 'ouvertures', ico: '📖',
    titre: L('Tes ouvertures', 'Your openings'),
    explication: L('On commence par tes premiers coups : les ouvertures choisies au questionnaire (le conseiller « Je ne sais pas quoi jouer » peut t’aider à en changer), puis ta première leçon.', 'We start with your first moves: the openings chosen in the questionnaire (the “I don’t know what to play” helper can help you change them), then your first lesson.'),
    retenir: L('Une ouverture se retient par ses idées : sortir les pièces, prendre le centre, roquer, et connaître les pièges de ta ligne.', 'You remember an opening by its ideas: develop your pieces, take the centre, castle, and know the traps of your line.') },
  { id: 'mat-1', type: 'problemes', theme: 'mateIn1', ico: '♚',
    titre: L('Mat en 1', 'Mate in 1'),
    explication: L('Le roi est mat quand il est en échec et ne peut ni fuir, ni prendre la pièce qui donne échec, ni mettre une pièce entre les deux.', 'The king is mated when it is in check and can neither escape, nor capture the checking piece, nor block the check.'),
    retenir: L('Regarde d’abord tous les échecs possibles, même ceux qui semblent fous.', 'First look at every possible check, even the crazy-looking ones.') },
  { id: 'mats-base', type: 'finales', ico: '🏁',
    titre: L('Mats de base', 'Basic mates'),
    explication: L('Avec deux tours ou une dame (et ton roi), on pousse le roi adverse vers le bord puis on donne mat. Tu joues contre Stockfish, qui défend au mieux. En bonus : le mat avec une seule Tour, plus difficile.', 'With two rooks or a queen (and your king), you drive the enemy king to the edge, then mate it. You play against Stockfish, which defends as well as possible. Bonus: mate with a single rook, which is harder.'),
    retenir: L('Attention au pat : tant que tu ne donnes pas mat, le roi adverse doit toujours avoir un coup possible.', 'Beware of stalemate: until you give mate, the enemy king must always have a legal move.') },
  { id: 'en-prise', type: 'problemes', theme: 'hangingPiece', ico: '🎁',
    titre: L('Pièce en prise', 'Hanging piece'),
    explication: L('Une pièce est « en prise » quand elle est attaquée et pas assez défendue : on peut la prendre sans rien perdre. Valeur des pièces : pion 1, Cavalier 3, Fou 3, Tour 5, Dame 9.', 'A piece is “hanging” when it is attacked and not defended enough: it can be taken for free. Piece values: pawn 1, knight 3, bishop 3, rook 5, queen 9.'),
    retenir: L('Avant chaque coup, demande-toi : qu’attaque son dernier coup ? Une de ses pièces est-elle sans défense ?', 'Before every move, ask yourself: what does their last move attack? Is one of their pieces undefended?') },
  { id: 'couloir', type: 'problemes', theme: 'backRankMate', ico: '🧱',
    titre: L('Mat du couloir', 'Back-rank mate'),
    explication: L('Un roi resté derrière ses pions sur la dernière rangée n’a aucune case de fuite : une tour ou une dame qui arrive sur cette rangée donne mat.', 'A king stuck behind its own pawns on the back rank has no escape square: a rook or queen landing on that rank gives mate.'),
    retenir: L('Vise la dernière rangée adverse ; pour ton roi, garde un défenseur sur ta dernière rangée ou ouvre-lui une case (par exemple en avançant un pion devant lui).', 'Aim at the opponent’s back rank; for your own king, keep a defender on your back rank or give it a square (for example by pushing a pawn in front of it).') },
  { id: 'fourchette', type: 'problemes', theme: 'fork', ico: '🍴',
    titre: L('Fourchette', 'Fork'),
    explication: L('Une seule pièce attaque deux pièces (ou plus) en même temps : l’adversaire ne peut en sauver qu’une. Le Cavalier est la pièce des fourchettes, mais tout le monde peut en faire, même un pion.', 'One piece attacks two (or more) pieces at once: the opponent can only save one. The knight is the forking piece, but any piece can fork, even a pawn.'),
    retenir: L('Cherche les pièces adverses non défendues et le roi : une case qui attaque deux d’entre elles est une fourchette.', 'Look for undefended enemy pieces and the king: a square that attacks two of them is a fork.') },
  { id: 'clouage', type: 'problemes', theme: 'pin', ico: '📌',
    titre: L('Clouage', 'Pin'),
    explication: L('Une pièce est clouée quand elle ne peut pas bouger sans découvrir, derrière elle sur la même ligne, une pièce plus importante. Clouée devant son roi, elle n’a pas le droit de quitter cette ligne.', 'A piece is pinned when it cannot move without exposing a more valuable piece behind it on the same line. Pinned in front of its king, it is not allowed to leave that line.'),
    retenir: L('Une pièce clouée défend mal : attaque-la encore une fois, avec un pion si possible.', 'A pinned piece is a poor defender: attack it once more, with a pawn if you can.') },
  { id: 'enfilade', type: 'problemes', theme: 'skewer', ico: '🍢',
    titre: L('Enfilade', 'Skewer'),
    explication: L('Le contraire du clouage : tu attaques une pièce importante (souvent le roi ou la dame) ; quand elle s’écarte, tu prends la pièce qui était derrière elle.', 'The reverse of a pin: you attack a valuable piece (often the king or queen); when it steps aside, you take the piece that was behind it.'),
    retenir: L('Deux pièces adverses alignées sur une ligne, une colonne ou une diagonale : cherche une enfilade avec une tour, un fou ou la dame.', 'Two enemy pieces lined up on a rank, file or diagonal: look for a skewer with a rook, bishop or queen.') },
  { id: 'mat-2', type: 'problemes', theme: 'mateIn2', ico: '♛',
    titre: L('Mat en 2', 'Mate in 2'),
    explication: L('Un premier coup forcé (souvent un échec, parfois un sacrifice) qui ne laisse qu’une ou deux réponses, puis le mat.', 'A forcing first move (often a check, sometimes a sacrifice) that leaves only one or two replies, then mate.'),
    retenir: L('Pour chaque coup candidat, demande-toi : que peut-il répondre ? Puis cherche le mat après chaque réponse.', 'For each candidate move, ask: what can they reply? Then look for mate after each reply.') },
];

export const etapeDe = (id) => ETAPES.find((e) => e.id === id) || null;

export function lire(storage = globalThis.localStorage) {
  try {
    const v = JSON.parse(storage.getItem(KEY) || 'null');
    if (v && typeof v === 'object') return { propose: !!v.propose, etapes: v.etapes && typeof v.etapes === 'object' ? v.etapes : {} };
  } catch { /* illisible */ }
  return { propose: false, etapes: {} };
}
export function ecrire(d, storage = globalThis.localStorage) {
  try { storage.setItem(KEY, JSON.stringify(d)); } catch { /* stockage plein */ }
}

// Un problème du parcours : n = terminés (comptent pour l'étape), ok = réussis du premier coup (pour info).
export function noter(d, id, reussi) {
  const e = { ok: 0, n: 0, ...(d.etapes[id] || {}) };
  e.n++;
  if (reussi) e.ok++;
  return { ...d, etapes: { ...d.etapes, [id]: e } };
}

// État de toutes les étapes. ctx : { finales: { id: { ok } }, aChoisi: bool, lecons: nombre }.
// Retour : [{ ...etape, fait, ok, objectif, ouverte }] ; une étape est ouverte si la précédente est faite.
export function etat(d, ctx = {}) {
  let precedenteFaite = true;
  return ETAPES.map((e) => {
    let ok;
    let objectif;
    if (e.type === 'problemes') { ok = Math.min(OBJECTIF, d.etapes[e.id]?.n || 0); objectif = OBJECTIF; }
    else if (e.type === 'finales') { ok = FINALES_PARCOURS.filter((f) => ctx.finales?.[f]?.ok).length; objectif = FINALES_PARCOURS.length; }
    else { ok = (ctx.aChoisi ? 1 : 0) + (ctx.lecons > 0 ? 1 : 0); objectif = 2; }
    const fait = ok >= objectif;
    // Une étape déjà commencée reste ouverte (progression faite avant le nouvel ordre du 2026-12-04).
    const ouverte = precedenteFaite || ok > 0;
    precedenteFaite = precedenteFaite && fait;
    return { ...e, ok, objectif, fait, ouverte };
  });
}

// Étape en cours : la première ouverte et pas faite (null quand le parcours est terminé).
export const enCours = (etats) => etats.find((e) => e.ouverte && !e.fait) || null;

// Proposé d'office au premier lancement aux débutants (cote « moins de 1000 » ou « je ne sais pas »).
export const pourDebutant = (cote) => cote === 'moins1000' || cote === 'inconnu';
// Parcours proposé selon les réponses du questionnaire (13 déc.) : objectif « Apprendre les bases » (sauf plus de 1400),
// ou joueur débutant qui n'a pas choisi « Gagner des points » ni « Préparer un tournoi » (il n'en a pas besoin).
export const VISE_RESULTAT = ['points', 'tournoi', 'gagner', 'ouvertures'];
export function parcoursPour(profil) {
  if (!profil) return false;
  if (profil.objectif === 'bases') return profil.cote !== 'plus1400';
  return pourDebutant(profil.cote) && !VISE_RESULTAT.includes(profil.objectif);
}

// Niveau des explications d'après le niveau donné au questionnaire (et l'objectif « apprendre les bases »).
export function niveauExplications(profil) {
  const c = profil?.cote;
  if (!c) return null;
  if (['regles', 'moins1000', 'inconnu'].includes(c) || (profil.objectif === 'bases' && c !== 'plus1400')) return 'debutant';
  return c === 'plus1400' ? 'confirme' : 'intermediaire';
}
