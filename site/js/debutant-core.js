// Nouveau parcours débutant (21 déc., maquette https://claude.ai/artifact/ET3gz3k3imEYiywwCLwfaJ) : 9 étapes, chacune en
// 3 temps : 1. l'idée avec Miguel (2 à 3 écrans), 2. cinq vrais problèmes faciles (base Lichess CC0,
// site/data/parcours-problemes.json GÉNÉRÉ par scripts/parcours-problemes.mjs), 3. un match contre Miguel (20 coups le
// plus souvent). Le match est validé sans gagner : aucune pièce donnée et pas d'avantage perdu (calcul Stockfish).
// Pause et reprise quand on veut ; tout peut se refaire. Logique pure (node:test). Positions des écrans contrôlées par
// chess.js dans les tests ; aucun chiffre d'évaluation dans les textes.
// Données : coach-echecs:debutant-v1 { idee: { id: true }, pb: { id: [ids] }, match: { id: { etoiles, ok, date } } }.
import { langue } from './i18n.js';
import { etoilesNouveau } from './match-parcours-core.js';
const L = (fr, en) => (langue() === 'en' ? en : fr);

export const KEY = 'coach-echecs:debutant-v1';
export const NB_PROBLEMES = 5;
export const COUPS_MATCH = 20;
const DEPART = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

// Écran d'idée : texte de Miguel, position, flèches (best = vert : toujours le meilleur coup de Stockfish, contrôlé à
// profondeur 16 le 21 déc. ; threat = rouge), camp vu en bas.
// match : objectif 'normal' (20 coups : rien donné, pas d'avantage perdu), 'mat' (donner mat), 'dame' (faire une
// dame), 'avantage' (garder un gros avantage) ; fen de départ ; niveau conseillé de Miguel. Un match différent par étape
// (22 déc.) : 'menace' (parer ses menaces), 'cachee' et 'mat2' (départ d'une vraie position tirée au hasard dans
// parcours-problemes.json → matchs[positions]), 'plan' (sortir cavaliers et fous, roquer) : match-parcours-core.js.
export const ETAPES = [
  { id: 'check-list', titre: L('Les 3 questions avant chaque coup', 'The 3 questions before every move'), sous: L('3 questions qui évitent de donner des pièces', '3 questions that stop you giving pieces away'),
    idee: [
      { fen: 'rnbqkbnr/pppp1ppp/8/4p2Q/4P3/8/PPPP1PPP/RNB1KBNR b KQkq - 1 2', camp: 'b', fleches: [{ from: 'h5', to: 'e5', kind: 'threat' }, { from: 'h5', to: 'f7', kind: 'threat' }],
        texte: L('Petite chose avant de commencer : j’écris les coups en abrégé (R = roi, D = dame, T = tour, F = fou, C = cavalier, rien = pion), et je t’écris toujours en mots à côté. Question 1 : qu’attaque son dernier coup ? Ici, la dame blanche vise le pion e5 et le pion f7.', 'One small thing first: I write moves in short (K = king, Q = queen, R = rook, B = bishop, N = knight, nothing = pawn), and I always write them in words next to it. Question 1: what does their last move attack? Here the white queen eyes the e5 pawn and the f7 pawn.') },
      { fen: 'r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3', camp: 'b', fleches: [{ from: 'c4', to: 'f7', kind: 'threat' }, { from: 'h5', to: 'f7', kind: 'threat' }],
        texte: L('Question 2 : mes pièces sont-elles assez défendues ? Le pion f7 est attaqué deux fois et défendu une seule fois, par le roi.', 'Question 2: are my pieces defended enough? The f7 pawn is attacked twice and defended only once, by the king.') },
      { fen: 'r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3', camp: 'b', fleches: [{ from: 'd8', to: 'e7', kind: 'best' }],
        texte: L('Question 3 : mon coup laisse-t-il quelque chose ? 3…De7 (la dame va en e7) défend à la fois f7 et e5, sans rien laisser en prise.', 'Question 3: does my move leave anything hanging? 3…Qe7 (the queen goes to e7) defends both f7 and e5, leaving nothing hanging.') },
    ],
    themes: L('pièces en prise', 'hanging pieces'), match: { objectif: 'normal', niveau: 1 } },
  { id: 'menace', titre: L('Voir la menace', 'Spot the threat'), sous: L('Que ferait-il s’il rejouait ?', 'What would they do if they moved again?'),
    idee: [
      { fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p1N1/2B1P3/8/PPPP1PPP/RNBQK2R b KQkq - 5 4', camp: 'b', fleches: [{ from: 'g5', to: 'f7', kind: 'threat' }, { from: 'c4', to: 'f7', kind: 'threat' }],
        texte: L('Après chaque coup adverse, demande-toi : s’il rejouait tout de suite, que prendrait-il ? Ici, le cavalier menace de prendre en f7 : il attaquerait la dame et la tour en même temps.', 'After every opponent move, ask yourself: if they moved again right now, what would they take? Here the knight threatens to take on f7, attacking the queen and the rook at once.') },
      { fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p1N1/2B1P3/8/PPPP1PPP/RNBQK2R b KQkq - 5 4', camp: 'b', fleches: [{ from: 'd7', to: 'd5', kind: 'best' }],
        texte: L('Une fois la menace vue, on la pare : 4…d5 (le pion va en d5) coupe la route du fou vers f7.', 'Once you see the threat, you parry it: 4…d5 (the pawn goes to d5) blocks the bishop’s path to f7.') },
    ],
    themes: L('coups de défense', 'defensive moves'), match: { objectif: 'menace', niveau: 1 } },
  { id: 'cachees', titre: L('Les attaques cachées', 'Hidden attacks'), sous: L('Découverte, échec double, enfilade', 'Discovered attack, double check, skewer'),
    idee: [
      { fen: '4k3/1q6/8/8/4B3/8/8/4R1K1 w - - 0 1', camp: 'w', fleches: [{ from: 'e4', to: 'b7', kind: 'best' }, { from: 'e1', to: 'e8', kind: 'threat' }],
        texte: L('Attaque à la découverte : le fou s’en va prendre la dame et, en partant, libère la tour qui donne échec au roi.', 'Discovered attack: the bishop leaves to take the queen and, by moving, uncovers the rook, which checks the king.') },
      { fen: '4k3/1q6/8/8/4N3/8/8/4R1K1 w - - 0 1', camp: 'w', fleches: [{ from: 'e4', to: 'd6', kind: 'best' }, { from: 'e1', to: 'e8', kind: 'threat' }],
        texte: L('Échec double : le cavalier donne échec ET libère la tour. Deux échecs à la fois : le roi est obligé de bouger, puis le cavalier prend la dame.', 'Double check: the knight gives check AND uncovers the rook. Two checks at once: the king has to move, then the knight takes the queen.') },
      { fen: '6q1/8/8/3k4/8/8/8/1B5K w - - 0 1', camp: 'w', fleches: [{ from: 'b1', to: 'a2', kind: 'best' }, { from: 'a2', to: 'g8', kind: 'threat' }],
        texte: L('Enfilade : Fa2 (le fou va en a2) donne échec au roi ; quand il s’écarte, le fou prend la dame cachée derrière lui.', 'Skewer: Ba2 (the bishop goes to a2) checks the king; when it steps aside, the bishop takes the queen hidden behind it.') },
    ],
    themes: L('attaques cachées', 'hidden attacks'), match: { objectif: 'cachee', niveau: 2, positions: 'cachees', coups: 8 } },
  { id: 'tour', titre: L('Le mat avec une seule tour', 'Mate with a single rook'), sous: L('La tour coupe, le roi aide', 'The rook cuts off, the king helps'),
    idee: [
      { fen: '4k3/8/R7/8/8/8/8/4K3 w - - 0 1', camp: 'w',
        texte: L('La tour coupe l’échiquier : elle garde toute une rangée. Le roi noir ne peut plus descendre.', 'The rook cuts the board: it guards a whole rank. The black king can no longer come down.') },
      { fen: '3k4/8/3K4/8/8/8/8/R7 w - - 0 1', camp: 'w', fleches: [{ from: 'a1', to: 'a8', kind: 'best' }],
        texte: L('Ton roi vient se placer en face du roi adverse. Alors la tour donne échec sur le bord : c’est mat.', 'Your king stands facing the enemy king. Then the rook checks along the edge: it is mate.') },
      { fen: 'R2k4/8/3K4/8/8/8/8/8 b - - 1 1', camp: 'w',
        texte: L('Mat ! Le roi blanc garde les cases de la 7e rangée, la tour garde toute la 8e. Attention au pat : laisse toujours un coup au roi noir tant que tu ne donnes pas mat.', 'Mate! The white king guards the squares on the 7th rank, the rook guards the whole 8th. Beware of stalemate: always leave the black king a move until you give mate.') },
    ],
    themes: L('mats avec une tour', 'rook mates'), match: { objectif: 'mat', niveau: 1, fen: '8/8/8/4k3/8/8/8/R3K3 w - - 0 1', coups: 40 } },
  { id: 'pions', titre: L('Les finales de pions', 'Pawn endgames'), sous: L('Le roi devient une pièce forte', 'The king becomes a strong piece'),
    idee: [
      { fen: '8/8/4k3/8/8/4K3/4P3/8 w - - 0 1', camp: 'w', fleches: [{ from: 'e3', to: 'e4', kind: 'best' }],
        texte: L('Quand les dames sont parties, le roi n’a plus peur : fais-le avancer devant tes pions.', 'Once the queens are gone, the king has nothing to fear: march it in front of your pawns.') },
      { fen: '8/8/4k3/8/3PP3/4K3/8/8 w - - 0 1', camp: 'w',
        texte: L('Pousse tes pions ensemble, côte à côte, avec le roi derrière pour les protéger. Au bout : une nouvelle dame.', 'Push your pawns together, side by side, with the king behind to protect them. At the end: a new queen.') },
    ],
    themes: L('finales de pions', 'pawn endgames'), match: { objectif: 'dame', niveau: 1, fen: '8/8/4k3/8/3PP3/4K3/8/8 w - - 0 1', coups: 30 } },
  { id: 'avantage', titre: L('Quand tu as l’avantage', 'When you are ahead'), sous: L('Échanger, rester prudent', 'Trade, stay careful'),
    idee: [
      { fen: 'r1bqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', camp: 'w',
        texte: L('Il manque un cavalier à Miguel : tu as l’avantage. Pour le garder, échange les pièces : moins il en reste, plus ta pièce en plus compte.', 'Miguel is missing a knight: you are ahead. To keep it, trade pieces: the fewer remain, the more your extra piece counts.') },
      { fen: 'r1bqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', camp: 'w',
        texte: L('Ne cours pas après les pions : mets ton roi à l’abri, défends tout, et ne laisse aucune pièce en prise.', 'Don’t chase pawns: put your king somewhere safe, defend everything, and leave no piece hanging.') },
    ],
    themes: L('positions gagnantes', 'winning positions'), match: { objectif: 'avantage', niveau: 2, fen: 'r1bqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1' } },
  { id: 'plan', titre: L('Un plan au milieu de partie', 'A middlegame plan'), sous: L('Sortir, roquer, relier les tours', 'Develop, castle, connect the rooks'),
    idee: [
      { fen: DEPART, camp: 'w',
        texte: L('Un plan simple en 3 temps : sors tes cavaliers et tes fous, roque, puis relie tes tours.', 'A simple 3-step plan: bring out your knights and bishops, castle, then connect your rooks.') },
      { fen: 'r1bq1rk1/ppp1bppp/2np1n2/4p3/3PP3/2NBBN2/PPP1QPPP/R4RK1 w - - 0 9', camp: 'w', fleches: [{ from: 'a1', to: 'f1', kind: 'stat' }],
        texte: L('Relier les tours, c’est ne plus rien laisser entre elles sur ta première rangée (ici : cavaliers, fous et dame sont sortis, le roi a roqué). Tes deux tours se protègent l’une l’autre et peuvent glisser sur toute la rangée.', 'Connecting the rooks means leaving nothing between them on your first rank (here: knights, bishops and queen are out, the king has castled). Your two rooks protect each other and can slide along the whole rank.') },
      { fen: 'r4rk1/ppp2ppp/2n5/4p3/4P3/5N2/PPP2PPP/R2R2K1 w - - 0 1', camp: 'w', fleches: [{ from: 'd1', to: 'd8', kind: 'stat' }],
        texte: L('Ensuite, pose une tour sur une colonne ouverte : une colonne où il n’y a plus aucun pion (ici, la colonne d). Pourquoi ? Rien ne la bloque : elle va jusqu’au camp adverse, attaque de loin et peut entrer chez lui. Une tour cachée derrière ses pions ne fait presque rien.', 'Next, put a rook on an open file: a file with no pawns left (here, the d-file). Why? Nothing blocks it: it reaches the enemy camp, attacks from afar and can break in. A rook hidden behind its pawns does almost nothing.') },
      { fen: 'r1bq1rk1/ppp2ppp/2np1n2/2b1p3/2B1P3/2PP1N2/PP3PPP/RNBQ1RK1 w - - 0 7', camp: 'w',
        texte: L('Enfin, cherche ta pièce la moins bien placée : celle qui ne fait rien, encore sur sa case de départ ou bloquée par tes pions. Améliore-la en premier. Ici, le cavalier b1 et le fou c1 ne sont pas encore sortis.', 'Finally, find your worst-placed piece: the one doing nothing, still on its starting square or blocked by your pawns. Improve it first. Here, the knight on b1 and the bishop on c1 have not come out yet.') },
    ],
    themes: L('milieu de partie', 'middlegame'), match: { objectif: 'plan', niveau: 2 } },
  { id: 'mat-2', titre: L('Le mat en 2', 'Mate in 2'), sous: L('Les coups qui forcent d’abord', 'Forcing moves first'),
    idee: [
      { fen: '2r3k1/5ppp/8/8/8/8/3R1PPP/3R2K1 w - - 0 1', camp: 'w', fleches: [{ from: 'd2', to: 'd8', kind: 'best' }],
        texte: L('Regarde d’abord les échecs, les prises et les menaces. Ici : Td8+ (la tour va en d8, échec) ! La tour noire est obligée de prendre…', 'Look at checks, captures and threats first. Here: Rd8+ (the rook goes to d8, check)! The black rook has to take…') },
      { fen: '3r2k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 2', camp: 'w', fleches: [{ from: 'd1', to: 'd8', kind: 'best' }],
        texte: L('… et la deuxième tour reprend en d8 : mat du couloir. Le roi est enfermé derrière ses propres pions.', '… and the second rook takes back on d8: back-rank mate. The king is shut in behind its own pawns.') },
    ],
    themes: L('mats en 2', 'mates in 2'), match: { objectif: 'mat2', niveau: 2, positions: 'mat-2', coups: 6 } },
  { id: 'ouverture', titre: L('Ton ouverture', 'Your opening'), sous: L('Miguel te propose une ouverture', 'Miguel suggests an opening'),
    idee: [
      { fen: DEPART, camp: 'w', fleches: [{ from: 'e2', to: 'e4', kind: 'best' }],
        texte: L('Les 3 principes de l’ouverture : prends le centre avec tes pions, sors tes pièces, mets ton roi à l’abri en roquant.', 'The 3 opening principles: take the centre with your pawns, develop your pieces, put your king safe by castling.') },
      { fen: DEPART, camp: 'w',
        texte: L('Une ouverture, c’est une façon de jouer ces premiers coups, toujours la même. Je t’en propose une, faite pour débuter.', 'An opening is a way of playing those first moves, always the same. I’ll suggest one, made for beginners.') },
    ],
    themes: L('pièges d’ouverture', 'opening traps'), match: { objectif: 'normal', niveau: 2, ouverture: true } },
];

export const etapeDe = (id) => ETAPES.find((e) => e.id === id) || null;

export function lire(store = globalThis.localStorage) {
  try {
    const v = JSON.parse(store?.getItem(KEY) || 'null');
    if (v && typeof v === 'object') return { idee: v.idee || {}, pb: v.pb || {}, match: v.match || {}, ...(v.pause ? { pause: v.pause } : {}), ...(v.depart ? { depart: v.depart } : {}) };
  } catch { /* illisible */ }
  return { idee: {}, pb: {}, match: {} };
}
export function ecrire(d, store = globalThis.localStorage) { try { store?.setItem(KEY, JSON.stringify(d)); } catch { /* stockage bloqué */ } return d; }

export const ideeVue = (d, id) => ({ ...d, idee: { ...d.idee, [id]: true } });
export function problemeFait(d, id, pid) {
  const l = d.pb[id] || [];
  return l.includes(pid) ? d : { ...d, pb: { ...d.pb, [id]: [...l, pid] } };
}
// Garde le meilleur résultat d'un match (les étoiles ne redescendent jamais).
export function noterMatch(d, id, { etoiles, ok }, date) {
  const avant = d.match[id];
  if (avant && avant.etoiles >= etoiles && (avant.ok || !ok)) return d;
  return { ...d, match: { ...d.match, [id]: { etoiles: Math.max(etoiles, avant?.etoiles || 0), ok: ok || !!avant?.ok, date } } };
}

// Les problèmes de l'étape : d'abord ceux pas encore faits (5), puis, pour refaire, toute la liste dans l'ordre.
export function problemesDe(d, id, banque) {
  const l = banque?.[id] || [];
  const faits = new Set(d.pb[id] || []);
  const restants = l.filter((p) => !faits.has(p[0]));
  const besoin = NB_PROBLEMES - Math.min(NB_PROBLEMES, faits.size);
  return besoin > 0 ? restants.slice(0, besoin) : l.slice(0, NB_PROBLEMES);
}

// État de chaque étape (dans l'ordre) : temps faits, étape faite, ouverte (la 1re, ou la précédente faite, ou déjà
// commencée), étoiles du match.
// depart : nombre de premières étapes « passées » (joueur 400–800 : il connaît déjà) — comptées comme faites, toujours
// rejouables (audit par niveau, 24 déc.).
export const ETAPES_PASSEES = 2;
export const avecDepart = (d, n = ETAPES_PASSEES) => ({ ...d, depart: n });
export function etat(d) {
  let precedente = true;
  const depart = Math.max(0, Math.min(ETAPES.length, Number(d.depart) || 0));
  return ETAPES.map((e, i) => {
    const idee = !!d.idee[e.id];
    const pb = Math.min(NB_PROBLEMES, (d.pb[e.id] || []).length);
    const m = d.match[e.id] || null;
    const match = !!m?.ok;
    const reussie = idee && pb >= NB_PROBLEMES && match;
    const passee = i < depart && !reussie;
    const fait = reussie || passee;
    const commencee = idee || pb > 0 || !!m;
    const ouverte = precedente || commencee;
    precedente = precedente && fait;
    return { ...e, idee: e.idee, ideeOk: idee, pbOk: pb, matchOk: match, matchJoue: !!m, etoiles: m?.etoiles || 0, fait, passee, ouverte, commencee };
  });
}
export const enCours = (etats) => etats.find((e) => e.ouverte && !e.fait) || null;
export const faites = (etats) => etats.filter((e) => e.fait).length;
export const termine = (d) => etat(d).every((e) => e.fait);
// Le temps à faire dans une étape : 'idee', 'pb', 'match' ou null (étape faite).
export const tempsSuivant = (e) => (!e.ideeOk ? 'idee' : e.pbOk < NB_PROBLEMES ? 'pb' : !e.matchOk ? 'match' : null);

// Résultat d'un match → étoiles et validation. res : { donnees, cp (centipions, point de vue du joueur ; mat = ±10000),
// coups (les miens), issue ('v' | 'n' | 'd' | null si arrêté au nombre de coups), mat (j'ai donné mat), dame (j'ai fait
// une dame) }. Normal : 1 étoile = match joué jusqu'au bout ; 2 = aucune pièce donnée et pas derrière (validé) ;
// 3 = en plus, avantage net à la fin (ou victoire).
export const SEUIL_DERRIERE = -100; // un pion de retard ou plus : avantage perdu
export const SEUIL_NET = 150;
export const SEUIL_GROS = 300; // « quand tu as l'avantage » : la pièce en plus doit être encore là
export function etoilesMatch(etape, res) {
  const o = etape.match.objectif;
  const nouveau = etoilesNouveau(o, res);
  if (nouveau) return nouveau;
  const propre = !res.donnees;
  if (res.issue === 'd') return { etoiles: 0, ok: false };
  if (o === 'mat') {
    if (!res.mat) return { etoiles: res.issue === 'n' ? 0 : 1, ok: false };
    return { etoiles: res.coups <= 20 ? 3 : 2, ok: true };
  }
  if (o === 'dame') {
    if (!res.dame && !res.mat) return { etoiles: res.issue === 'n' ? 0 : 1, ok: false };
    return { etoiles: propre ? 3 : 2, ok: true };
  }
  if (res.issue === 'v') return { etoiles: 3, ok: true };
  const seuil = o === 'avantage' ? SEUIL_GROS : SEUIL_DERRIERE;
  const tient = res.cp != null && res.cp >= seuil;
  if (!propre || !tient) return { etoiles: res.issue === 'n' && o !== 'avantage' && propre ? 2 : 1, ok: res.issue === 'n' && o !== 'avantage' && propre };
  const net = o === 'avantage' ? res.cp >= SEUIL_GROS + 200 : res.cp >= SEUIL_NET;
  return { etoiles: net ? 3 : 2, ok: true };
}

// Les 2 moments du bilan (notes du verdict de chaque coup, coup-partie-core) : mon plus gros raté (avec le pourquoi et
// le meilleur coup) et mon meilleur coup. Rien si la partie n'a rien de notable.
const GRAVITE = { gaffe: 3, erreur: 2, imprecision: 1 };
export function deuxMoments(notes = []) {
  const rate = notes.filter((x) => GRAVITE[x.id]).sort((a, b) => GRAVITE[b.id] - GRAVITE[a.id] || a.ply - b.ply)[0] || null;
  const bien = notes.filter((x) => x.id === 'meilleur').sort((a, b) => (b.ply ?? 0) - (a.ply ?? 0))[0] || notes.filter((x) => x.id === 'bon')[0] || null;
  return [bien && { genre: 'bien', ...bien }, rate && { genre: 'rate', ...rate }].filter(Boolean);
}
