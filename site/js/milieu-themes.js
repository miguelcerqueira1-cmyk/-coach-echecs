// Leçons de milieu de partie par thème. Le principe est une règle classique, écrite sans chiffre ; les
// exemples sont les fiches de MES ouvertures dont le texte français (plan ou structure) nomme ce thème
// (motif ci-dessous) : la fiche dit elle-même qu'elle illustre le thème, rien n'est déduit ailleurs.
import { langue } from './i18n.js';
const L = (fr, en) => (langue() === 'en' ? en : fr);

export const THEMES_MILIEU = [
  { id: 'centre-ferme', motif: /centre (est |reste )?(bloqué|fermé)|chaîne de pions/i,
    titre: () => L('Le centre fermé', 'The closed centre'),
    principe: () => L('Quand les pions du centre sont bloqués, le jeu passe sur les ailes. Règle classique : attaque du côté où pointe ta chaîne de pions, et prépare une poussée de rupture pour ouvrir une colonne. Rien ne presse au centre : prends le temps d’amener tes pièces vers la bonne aile.', 'When the centre pawns are locked, the play moves to the wings. Classic rule: attack on the side your pawn chain points to, and prepare a pawn break to open a file. Nothing is urgent in the centre: take the time to bring your pieces to the right wing.') },
  { id: 'pion-isole', motif: /isolé/i,
    titre: () => L('Le pion isolé', 'The isolated pawn'),
    principe: () => L('Un pion isolé n’a plus de pion voisin pour le protéger. Si c’est le tien : il te donne de l’espace et des cases pour tes pièces, alors garde les pièces et attaque. Si c’est celui de l’adversaire : bloque la case devant lui avec une pièce (souvent un Cavalier) et échange les pièces, car en finale il devient une faiblesse.', 'An isolated pawn has no neighbouring pawn to protect it. If it is yours: it gives you space and squares for your pieces, so keep the pieces and attack. If it is your opponent’s: block the square in front of it with a piece (often a knight) and trade pieces, because in the endgame it becomes a weakness.') },
  { id: 'colonne', motif: /colonne (ouverte|semi-ouverte)|semi-ouverte/i,
    titre: () => L('Les colonnes ouvertes', 'Open files'),
    principe: () => L('Une colonne sans pion est une autoroute pour tes Tours : places-en une dessus, doublée si possible. Sur une colonne semi-ouverte (il n’y reste qu’un pion adverse), ta Tour attaque ce pion. Le but final : entrer sur l’avant-dernière rangée de l’adversaire.', 'A file with no pawns is a motorway for your rooks: put one on it, doubled if possible. On a half-open file (only an enemy pawn left on it), your rook attacks that pawn. The final goal: get onto the opponent’s second rank.') },
  { id: 'majorite', motif: /majorité/i,
    titre: () => L('La majorité de pions', 'The pawn majority'),
    principe: () => L('Si tu as plus de pions que l’adversaire sur une aile, avance-les ensemble pour créer un pion passé. Pousse d’abord le pion qui n’a pas d’adversaire en face. Échanger les pièces t’aide : en finale, le pion passé décide souvent.', 'If you have more pawns than your opponent on one wing, advance them together to create a passed pawn. First push the pawn that has no opposing pawn in front of it. Trading pieces helps you: in the endgame, the passed pawn often decides.') },
  { id: 'roques-opposes', motif: /roques? opposés/i,
    titre: () => L('Les roques opposés', 'Opposite-side castling'),
    principe: () => L('Quand les rois sont roqués de côtés différents, c’est une course : chacun pousse ses pions contre le roi adverse pour ouvrir des colonnes. Le premier qui ouvre gagne souvent : attaque d’abord, défends seulement si c’est indispensable.', 'When the kings have castled on opposite sides, it is a race: each side pushes its pawns against the enemy king to open files. The first to break through often wins: attack first, defend only when you must.') },
];

// Fiches (françaises, non traduites) de chaque thème : { themeId: [ids] }.
export function fichesParTheme(entriesFr) {
  const out = {};
  for (const t of THEMES_MILIEU) out[t.id] = (entriesFr || []).filter((e) => t.motif.test(`${e.plan || ''} ${e.structure || ''}`)).map((e) => e.id);
  return out;
}
