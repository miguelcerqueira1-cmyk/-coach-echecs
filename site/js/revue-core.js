// Revue d'une vraie partie « comme un coach » (Mes parties, 2026-12-10) : on avance coup par coup, chaque coup a une
// phrase simple. Logique pure (node:test). Rien n'est inventé :
// - mes coups : même jugement et même « pourquoi » que la partie contre l'ordinateur (coup-partie-core expliquerCoup),
//   à partir des deux évaluations Stockfish de l'analyse (avant / après) et de ses meilleurs coups ;
// - coups adverses : une faute adverse est signalée avec MA meilleure réponse calculée, et si je l'ai jouée ;
// - « coup de théorie » : theorie-core (base ECO, fiches, données Élite), comme contre l'ordinateur.
import { Chess } from '../vendor/chess.js';
import { expliquerCoup } from './coup-partie-core.js';
import { coupDeTheorie } from './theorie-core.js';
import { sanFr } from './analysis.js';
import { nomFr } from './lesson-core.js';
import { langue } from './i18n.js';
const L = (fr, en) => (langue() === 'en' ? en : fr);

const FAUTES = ['imprecision', 'erreur', 'gaffe'];
export const estFaute = (n) => !!n && FAUTES.includes(n.id);

function sanDe(fen, uci) {
  if (!uci || uci === '(none)') return null;
  try { return new Chess(fen).move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }).san; } catch { return null; }
}

/**
 * @param {{ san: string[], color: 'w'|'b' }} game  coups SAN de la partie, ma couleur
 * @param {Array<{cp:number, best:string|null}|null>} evals  évaluation Stockfish (Blancs) de chaque position, 0..n
 * @param {{ ouv?: object|null, elite?: object|null }} sources  données d'ouverture (facultatives)
 * @returns {Array<object|null>} une note par demi-coup : { i, moi, id, label, san, phrase, mieux, mieuxUci, uci, fenAvant }
 */
export function notesRevue(game, evals, { ouv = null, elite = null } = {}) {
  const c = new Chess();
  const notes = [];
  for (let i = 0; i < game.san.length; i++) {
    const fenAvant = c.fen();
    const mv = c.move(game.san[i]);
    const fenApres = c.fen();
    const e0 = evals[i], e1 = evals[i + 1];
    const moi = mv.color === game.color;
    if (!e0 || !e1 || e0.cp == null || e1.cp == null) { notes.push(null); continue; }
    const theorie = i < 30 ? coupDeTheorie({ ouv, elite, fenAvant, fenApres, san: mv.san }) : null;
    const v = expliquerCoup({
      fenAvant, uci: mv.lan,
      avant: { type: 'cp', value: e0.cp }, apres: c.isCheckmate() ? { type: 'mate', value: 0 } : { type: 'cp', value: e1.cp },
      meilleur: e0.best, reponse: e1.best, theorie, qui: 'adversaire',
    });
    if (!v) { notes.push(null); continue; }
    const base = { i, moi, id: v.id, label: v.label, san: sanFr(mv.san), uci: mv.lan, fenAvant, mieuxUci: estFaute(v) ? e0.best : null, mieux: estFaute(v) ? v.mieux : null };
    if (moi) {
      let phrase = v.pourquoi || '';
      if (v.id === 'theorie' && theorie?.nom) phrase = phrase || nomFr(theorie.nom);
      if (!phrase && v.id === 'meilleur') phrase = L('C’est le coup que Stockfish choisit.', 'It is the move Stockfish picks.');
      if (!phrase && v.id === 'bon') phrase = L('Rien à redire.', 'Nothing wrong with it.');
      notes.push({ ...base, phrase });
      continue;
    }
    // Coup adverse.
    if (estFaute(v)) {
      const rep = sanDe(fenApres, e1.best);
      const joue = game.san[i + 1];
      let phrase = L(`${sanFr(mv.san)} n’était pas le meilleur coup.`, `${sanFr(mv.san)} was not the best move.`);
      if (rep) {
        phrase += ' ' + L(`Tu pouvais en profiter avec ${sanFr(rep)}.`, `You could take advantage with ${sanFr(rep)}.`);
        if (joue) phrase += ' ' + (joue === rep ? L('Tu l’as trouvé ✔', 'You found it ✔') : L(`Tu as joué ${sanFr(joue)}.`, `You played ${sanFr(joue)}.`));
      }
      notes.push({ ...base, label: L(`Faute de ton adversaire (${v.label.replace(/\s*[?!✘]+$/, '').toLowerCase()})`, `Opponent’s mistake (${v.label.replace(/\s*[?!✘]+$/, '').toLowerCase()})`), phrase, adversaire: true, reponse: rep, reponseUci: rep ? e1.best : null, mieux: null, mieuxUci: null });
    } else {
      const phrase = v.id === 'theorie' && theorie?.nom ? L(`Coup de théorie (${nomFr(theorie.nom)}).`, `Book move (${theorie.nom}).`)
        : v.id === 'theorie' ? L('Coup de théorie.', 'Book move.') : L('Bon coup de ton adversaire.', 'A good move by your opponent.');
      notes.push({ ...base, label: L('Coup de ton adversaire', 'Opponent’s move'), phrase, adversaire: true });
    }
  }
  return notes;
}

// Compte de mes coups par catégorie (pour le résumé en haut de la revue).
export function compteMesCoups(notes) {
  const b = { meilleur: 0, bon: 0, theorie: 0, imprecision: 0, erreur: 0, gaffe: 0 };
  for (const n of notes) if (n?.moi && b[n.id] != null) b[n.id]++;
  return b;
}

// Indice de ma prochaine faute après `depuis` (ou la première), sinon -1.
export function prochaineFaute(notes, depuis = -1) {
  const k = notes.findIndex((n, i) => i > depuis && n?.moi && estFaute(n));
  return k >= 0 ? k : notes.findIndex((n) => n?.moi && estFaute(n));
}
