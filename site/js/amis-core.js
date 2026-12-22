// Amis en personnages (22 déc., maquette validée https://claude.ai/artifact/MJExFQf3dE8VdiRuMnZApy) : des adversaires
// au visage d'amis de l'utilisateur (avec leur accord), dessinés dans le style de Miguel (prof.js, option perso).
// Comme Miguel, l'ami n'est qu'un visage et des phrases : c'est Stockfish qui calcule, au niveau donné ; seules les
// ouvertures annoncées (ses ouvertures habituelles) sont jouées d'office, tant que la partie les suit. Logique pure.
import { Chess } from '../vendor/chess.js';
import { langue } from './i18n.js';
import { LIVRES } from './amis-livres.js';
const L = (fr, en) => (langue() === 'en' ? en : fr);

// livre : { w|b : { suite de coups depuis le départ (SAN, espaces) : [[coup, fois joué], …] } } ; tiré au sort selon les fois.
export const AMIS = [
  {
    id: 'dimitry', prenom: 'Dimitry', perso: 'dimitry', expr: 'content', niveau: 0, hasard: 0.75, // ≈ 400 Elo voulu par l'utilisateur : Skill 0 et 3 coups sur 4 au hasard (plus faible que le niveau 0)
    nom: 'Dimitry',
    sous: L('Gambit dame avec les Blancs, Sicilienne avec les Noirs.', 'Queen’s Gambit with White, Sicilian with Black.'),
    ouvertures: { w: L('Gambit dame', 'Queen’s Gambit'), b: L('Sicilienne', 'Sicilian') },
    // Livre : ses vrais coups (parties publiques Chess.com, avec son accord ; amis-livres.js GÉNÉRÉ), avec deux règles
    // voulues par l'utilisateur : toujours 1.d4 puis 2.c4 (Gambit dame) avec les Blancs, toujours 1…c5 contre 1.e4.
    livre: LIVRES.dimitry,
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
export function coupLivre(ami, historique, rng = Math.random) {
  const lot = ami?.livre?.[historique.length % 2 ? 'b' : 'w']?.[historique.join(' ')];
  if (!lot?.length) return null;
  const total = lot.reduce((t, [, n]) => t + n, 0);
  let x = rng() * total;
  const coup = (lot.find(([, n]) => (x -= n) < 0) || lot[0])[0];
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
