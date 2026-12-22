// Amis en personnages (22 déc., maquette validée https://claude.ai/artifact/MJExFQf3dE8VdiRuMnZApy) : des adversaires
// au visage d'amis de l'utilisateur (avec leur accord), dessinés dans le style de Miguel (prof.js, option perso).
// Comme Miguel, l'ami n'est qu'un visage et des phrases : c'est Stockfish qui calcule, au niveau donné ; seules les
// ouvertures annoncées (ses ouvertures habituelles) sont jouées d'office, tant que la partie les suit. Logique pure.
import { Chess } from '../vendor/chess.js';
import { langue } from './i18n.js';
const L = (fr, en) => (langue() === 'en' ? en : fr);

// livre : coups joués d'office, par suite de coups depuis la position de départ (SAN anglais, séparés par des espaces).
export const AMIS = [
  {
    id: 'dimitry', prenom: 'Dimitry', perso: 'dimitry', expr: 'content', niveau: 0, hasard: 0.75, // ≈ 400 Elo voulu par l'utilisateur : Skill 0 et 3 coups sur 4 au hasard (plus faible que le niveau 0)
    nom: 'Dimitry',
    sous: L('Gambit dame avec les Blancs, Sicilienne avec les Noirs.', 'Queen’s Gambit with White, Sicilian with Black.'),
    ouvertures: { w: L('Gambit dame', 'Queen’s Gambit'), b: L('Sicilienne', 'Sicilian') },
    livre: {
      // Blancs : Gambit dame (1.d4 d5 2.c4), puis le développement habituel selon la réponse.
      '': 'd4',
      'd4 d5': 'c4',
      'd4 d5 c4 e6': 'Nc3',
      'd4 d5 c4 c6': 'Nf3',
      'd4 d5 c4 dxc4': 'Nf3',
      'd4 d5 c4 Nf6': 'Nc3',
      // Noirs : Sicilienne (1.e4 c5), puis le coup habituel selon la suite.
      'e4': 'c5',
      'e4 c5 Nf3': 'd6',
      'e4 c5 Nc3': 'Nc6',
      'e4 c5 c3': 'Nf6',
    },
    // annonces : ce qu'il dit en jouant le coup qui fait son ouverture (clé = coups joués avant).
    annonces: {
      'd4 d5': ['Ok, moi je joue le Gambit dame !', 'OK, I’m playing the Queen’s Gambit!'],
      'e4': ['Ok, moi je joue la Sicilienne !', 'OK, I’m playing the Sicilian!'],
    },
    phrases: {
      debut: [['Salut ! On joue ?', 'Hi! Shall we play?'], ['Allez, une petite partie !', 'Come on, a quick game!']],
      jePrends: [['Hop, je prends ! Regarde qui la protégeait.', 'Hop, I’ll take it! Check what was protecting it.']],
      tuPrends: [['Aïe, bien vu !', 'Ouch, well spotted!']],
      echec: [['Échec ? J’arrive à m’en sortir.', 'Check? I’ll get out of it.']],
      gagne: [['Bravo, tu m’as battu ! On rejoue ?', 'Well done, you beat me! Rematch?']],
      perd: [['J’ai gagné celle-là ! Regarde le bilan, tu vas progresser.', 'I won that one! Look at the summary, you’ll improve.']],
      nulle: [['Match nul ! Belle bagarre.', 'A draw! Good fight.']],
    },
  },
];
export const amiDe = (id) => AMIS.find((a) => a.id === id) || null;

// Coup d'ouverture de l'ami pour la partie « historique » (SAN depuis la position de départ), ou null s'il faut
// laisser Stockfish jouer (partie sortie du livre, ou partie commencée ailleurs qu'à la position de départ).
export function coupLivre(ami, historique) {
  const coup = ami?.livre?.[historique.join(' ')];
  if (!coup) return null;
  const c = new Chess();
  try { for (const m of historique) c.move(m); return c.move(coup) ? coup : null; } catch { return null; }
}

// Phrase dite en jouant le coup d'ouverture (« Ok, moi je joue le Gambit dame ! »), ou '' sinon.
export function annonceAmi(ami, historique) {
  const a = ami?.annonces?.[historique.join(' ')];
  return a ? L(a[0], a[1]) : '';
}

export function phraseAmi(ami, moment, rng = Math.random) {
  const lot = ami?.phrases?.[moment] || [];
  if (!lot.length) return '';
  const [fr, en] = lot[Math.floor(rng() * lot.length)];
  return L(fr, en);
}
