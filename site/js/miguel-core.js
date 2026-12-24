// Miguel adversaire (21 déc., maquette https://claude.ai/artifact/ET3gz3k3imEYiywwCLwfaJ) : l'ordinateur, c'est Miguel,
// en 6 versions de plus en plus coriaces (niveaux 0 à 10 de partie-stockfish-core). Celui qui calcule reste Stockfish :
// Miguel n'est qu'un visage et des phrases (jamais moqueuses). Une version se débloque quand la précédente est « tenue » :
// une partie d'au moins 10 coups sans donner de pièce. Logique pure (node:test).
// Données : coach-echecs:miguel-v1 { tenues: { <version>: date }, parties: [{ d: date, n: pièces données, c: coups }] }
// (les 50 dernières parties d'au moins 5 coups : courbe « Pièces données » de Mes progrès).
import { Chess } from '../vendor/chess.js';
import { langue } from './i18n.js';
import { bilanPrises, bilanBrut } from './mondes-core.js';
const L = (fr, en) => (langue() === 'en' ? en : fr);

export const KEY = 'coach-echecs:miguel-v1';
// expr : expression du dessin (prof.js) ; pull : couleur du pull.
export const VERSIONS = [
  { id: 'tranquille', niveaux: [0, 1], expr: 'content', pull: '#ECE9E2', nom: L('Miguel tranquille', 'Easy-going Miguel'), sous: L('Souriant, il laisse parfois des pièces.', 'All smiles, he sometimes leaves pieces hanging.') },
  { id: 'joueur', niveaux: [2, 3], expr: 'clin', pull: '#CFE0C3', nom: L('Miguel joueur', 'Playful Miguel'), sous: L('Clin d’œil et petits pièges.', 'A wink and little traps.') },
  { id: 'serieux', niveaux: [4, 5], expr: 'reflechit', pull: '#7A9A6C', nom: L('Miguel sérieux', 'Serious Miguel'), sous: L('Il ne donne plus rien gratuitement.', 'He no longer gives anything away.') },
  { id: 'tournoi', niveaux: [6, 7], expr: 'concentre', pull: '#2D6A4F', nom: L('Miguel en tournoi', 'Tournament Miguel'), sous: L('Concentré comme en compétition.', 'Focused like in a tournament.') },
  { id: 'redoutable', niveaux: [8, 9], expr: 'enerve', pull: '#1B4332', nom: L('Miguel redoutable', 'Fearsome Miguel'), sous: L('Chaque erreur se paie.', 'Every mistake costs you.') },
  { id: 'afond', niveaux: [10], expr: 'furieux', pull: '#141414', nom: L('Miguel à fond', 'All-out Miguel'), sous: L('Pleine force. Bonne chance.', 'Full strength. Good luck.') },
];
export const versionDe = (niveau) => VERSIONS.find((v) => v.niveaux.includes(Number(niveau))) || VERSIONS[0];
export const COUPS_TENUE = 10; // coups à moi, au moins, pour qu'une partie compte

export function lire(store = globalThis.localStorage) {
  try { const v = JSON.parse(store?.getItem(KEY) || 'null'); if (v && typeof v === 'object') return { tenues: v.tenues && typeof v.tenues === 'object' ? v.tenues : {}, parties: Array.isArray(v.parties) ? v.parties : [] }; } catch { /* illisible */ }
  return { tenues: {}, parties: [] };
}
export const MAX_PARTIES = 50;
export const COUPS_COMPTE = 5;
export function noterPartie(d, { donnees, coups, date }) {
  if (coups < COUPS_COMPTE) return d;
  return { ...d, parties: [...(d.parties || []), { d: date, n: donnees, c: coups }].slice(-MAX_PARTIES) };
}
export function ecrire(d, store = globalThis.localStorage) { try { store?.setItem(KEY, JSON.stringify(d)); } catch { /* stockage bloqué */ } return d; }

// Débloquée : la 1re toujours ; sinon la précédente tenue, ou une partie déjà jouée à un de ses niveaux ou plus haut
// (bilans de partie-stockfish-core, pour ne rien retirer à qui jouait déjà à ces niveaux).
// Niveau de départ selon le niveau du questionnaire (prefs-core, audit du 24 déc.) : un joueur 800+ ne recommence pas
// contre « Miguel tranquille » ; les versions jusqu'à ce niveau sont ouvertes d'office (les plus faibles restent jouables).
export const DEPART_PAR_NIVEAU = [0, 1, 2, 3, 4];
export function niveauDepart(store = globalThis.localStorage) {
  try { const n = JSON.parse(store?.getItem('coach-echecs:prefs-v1') || 'null')?.level; return Number.isFinite(n) ? DEPART_PAR_NIVEAU[n] ?? null : null; } catch { return null; }
}
export function debloquee(d, id, bilans = {}, depart = niveauDepart()) {
  const i = VERSIONS.findIndex((v) => v.id === id);
  if (i <= 0) return i === 0;
  if (depart !== null && Math.min(...VERSIONS[i].niveaux) <= depart) return true;
  if (d.tenues[VERSIONS[i - 1].id]) return true;
  const min = Math.min(...VERSIONS[i].niveaux);
  return Object.entries(bilans || {}).some(([n, b]) => Number(n) >= min && (b.v + b.n + b.d) > 0);
}
export const niveauxOuverts = (d, bilans = {}, depart = niveauDepart()) => VERSIONS.filter((v) => debloquee(d, v.id, bilans, depart)).flatMap((v) => v.niveaux);
export const tenue = (d, id) => !!d.tenues[id];
export function noterTenue(d, id, date) { return d.tenues[id] ? d : { ...d, tenues: { ...d.tenues, [id]: date || true } }; }

// Matériel perdu par le camp qui vient de jouer « mv » depuis « fen » (échanges comptés en entier, prises seulement) :
// 0 = rien donné ; 3 = un cavalier ou un fou laissé à l'adversaire, etc.
export function perteCoup(fen, mv) {
  const c = new Chess(fen);
  const camp = c.turn();
  const avant = bilanBrut(c);
  c.move({ from: mv.from, to: mv.to, promotion: mv.promotion || 'q' });
  if (c.isCheckmate()) return 0;
  const d = bilanPrises(c) - avant;
  return Math.max(0, camp === 'w' ? -d : d);
}
export const SEUIL_DONNEE = 2; // perte de 2 ou plus = une pièce donnée (un pion seul ne compte pas)
export const estDonnee = (fen, mv) => perteCoup(fen, mv) >= SEUIL_DONNEE;

// Phrases de Miguel (jamais moqueuses), par version et par moment ; tirées au hasard.
const P = {
  debut: {
    tranquille: [['On joue ensemble ? Prends ton temps.', 'Shall we play? Take your time.'], ['Salut ! Je vais y aller doucement.', 'Hi! I’ll go easy.']],
    joueur: [['J’ai peut-être un petit piège pour toi…', 'I might have a little trap for you…'], ['Allez, montre-moi ce que tu sais faire !', 'Come on, show me what you can do!']],
    serieux: [['Cette fois, je ne te fais pas de cadeau.', 'This time, no gifts.'], ['Je vais réfléchir à chaque coup.', 'I’ll think about every move.']],
    tournoi: [['Comme en tournoi : concentration.', 'Like a tournament: focus.'], ['Pas de reprise dans ma tête.', 'No take-backs in my head.']],
    redoutable: [['Je vais punir chaque erreur.', 'I’ll punish every mistake.'], ['Prêt ? Moi, oui.', 'Ready? I am.']],
    afond: [['Pleine force. Bonne chance.', 'Full strength. Good luck.'], ['Montre-moi ton meilleur niveau.', 'Show me your best.']],
  },
  jePrends: {
    tranquille: [['Oh, je prends celle-là. Regarde bien qui la protégeait.', 'Oh, I’ll take that one. Check what was protecting it.']],
    joueur: [['Hop ! Elle était toute seule, celle-là.', 'Hop! That one was all alone.']],
    serieux: [['Je prends. Vérifie tes pièces avant chaque coup.', 'I’ll take it. Check your pieces before each move.']],
    tournoi: [['Pièce prise. On continue.', 'Piece taken. Let’s go on.']],
    redoutable: [['Je ne laisse rien passer.', 'I don’t let anything slide.']],
    afond: [['Merci.', 'Thanks.']],
  },
  tuPrends: {
    tranquille: [['Bien vu ! Je ne l’avais pas protégée.', 'Well spotted! I hadn’t protected it.']],
    joueur: [['Aïe… tu as vu ça !', 'Ouch… you saw that!']],
    serieux: [['Joli. Je dois faire plus attention.', 'Nice. I need to be more careful.']],
    tournoi: [['Bien joué. Je m’en souviendrai.', 'Well played. I’ll remember that.']],
    redoutable: [['Hmm. Tu es plus fort que je pensais.', 'Hmm. You’re stronger than I thought.']],
    afond: [['Impressionnant.', 'Impressive.']],
  },
  echec: {
    tranquille: [['Oh, échec ! Je dois protéger mon roi.', 'Oh, check! I must protect my king.']],
    joueur: [['Échec ? Je file !', 'Check? I’m off!']],
    serieux: [['Échec. Je m’en sors.', 'Check. I’ll get out of it.']],
    tournoi: [['Échec noté.', 'Check noted.']],
    redoutable: [['Un échec ne suffit pas.', 'One check isn’t enough.']],
    afond: [['Continue.', 'Go on.']],
  },
  gagne: { tous: [['Bravo, tu m’as battu ! Belle partie.', 'Well done, you beat me! Great game.']] },
  perd: { tous: [['Partie finie. Regarde le bilan : on apprend surtout de ces parties-là.', 'Game over. Look at the summary: these are the games you learn most from.']] },
  nulle: { tous: [['Match nul ! Personne n’a lâché.', 'A draw! Nobody gave in.']] },
};
export function phrase(moment, versionId, rng = Math.random) {
  const lot = P[moment]?.[versionId] || P[moment]?.tous || [];
  if (!lot.length) return '';
  const [fr, en] = lot[Math.floor(rng() * lot.length)];
  return L(fr, en);
}
// Expression de Miguel selon le moment (sa version garde son caractère).
export function expressionDe(moment, v) {
  if (moment === 'tuPrends' || moment === 'gagne') return 'surpris';
  if (moment === 'perd') return v.id === 'tranquille' ? 'content' : v.expr;
  if (moment === 'jePrends') return v.id === 'tranquille' ? 'clin' : v.expr;
  return v.expr;
}
