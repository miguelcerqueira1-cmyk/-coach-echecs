// Partie contre l'ordinateur (retour du 2026-12-05) : après chacun de mes coups, « bon / pas bon, et pourquoi », pour
// rendre la partie ludique ; bilan à la fin. Logique pure (testée par node:test). Rien n'est inventé :
// - le verdict vient de deux calculs de Stockfish à pleine force (avant / après mon coup, verdict-core.js) ;
// - le « pourquoi » d'un coup faible = la meilleure réponse adverse calculée par Stockfish, décrite par chess.js
//   (prise, échec, mat) ; le « pourquoi » d'un bon coup = un fait chess.js sur le coup (explain-free raisonsDuCoup).
import { lire, politique } from './prefs-core.js';
import { avecMots } from './notation-core.js';
import { Chess } from '../vendor/chess.js';
import { verdictCoup } from './verdict-core.js';
import { raisonsDuCoup, cibles, piecesEnDanger } from './explain-free.js';
import { sanFr } from './analysis.js';
import { nomFr } from './lesson-core.js';
import { langue } from './i18n.js';
const L = (fr, en) => (langue() === 'en' ? en : fr);

const ART = () => L({ p: 'ton pion', n: 'ton cavalier', b: 'ton fou', r: 'ta tour', q: 'ta dame', k: 'ton roi' }, { p: 'your pawn', n: 'your knight', b: 'your bishop', r: 'your rook', q: 'your queen', k: 'your king' });
const sansBalises = (s) => String(s || '').replace(/<[^>]*>/g, '');
const maj = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);

function jouerUci(fen, uci) {
  if (!uci || uci === '(none)') return null;
  try { return new Chess(fen).move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }); } catch { return null; }
}

/**
 * @param {{ fenAvant: string, uci: string, avant: object, apres: object, meilleur?: string|null, reponse?: string|null }} p
 * avant / apres : scores Stockfish (point de vue des Blancs) avant et après mon coup ;
 * meilleur : meilleur coup calculé avant (UCI) ; reponse : meilleure réponse adverse calculée après (UCI).
 * @returns {{ id: 'meilleur'|'bon'|'imprecision'|'erreur'|'gaffe', label, mark, san, pourquoi, mieux } | null}
 */
// etat (facultatif) : score de la position que montre la barre d'avantage ; la phrase « qui a l'avantage » le suit.
// theorie (facultatif) : résultat de coupDeTheorie() (theorie-core.js) pour ce coup ; s'il est connu de la théorie,
// une imprécision ou une erreur devient « Coup de théorie » (neutre), avec le coup que Stockfish préfère.
// voisine (facultatif) : résultat de theorieVoisine() — ce coup serait de la théorie si UN coup précédent était différent ;
// une phrase le dit (ex. « Avec …e6 au lieu de …c6 (Gambit Dame refusé), Fg5 serait un coup de théorie ; ici, il est moins bon. »).
export function phraseVoisine(voisine, san) {
  if (!voisine) return '';
  const c = (x) => `${voisine.blanc ? '' : '…'}${sanFr(x)}`;
  // Nom ECO entre parenthèses seulement pour qui veut les détails (1200+) : sinon la phrase est trop longue (audit 24 déc.).
  let tech = true;
  try { tech = politique(lire()).technique; } catch { /* hors navigateur : comme avant */ }
  const fr = tech ? ` (${nomFr(voisine.nom)})` : '', en = tech ? ` (${voisine.nom})` : '';
  return L(`Avec ${c(voisine.alt)} au lieu de ${c(voisine.orig)}${fr}, ${san} serait un coup de théorie ; ici, il est moins bon.`,
    `With ${c(voisine.alt)} instead of ${c(voisine.orig)}${en}, ${san} would be a book move; here it is weaker.`);
}

// qui : 'ordi' (partie contre l'ordinateur), 'adversaire' (revue d'une vraie partie, « Ton adversaire peut… ») ou un prénom
// (adversaire nommé : Miguel, un ami → « Miguel pouvait répondre… »).
export function expliquerCoup({ fenAvant, uci, avant, apres, meilleur = null, reponse = null, etat = null, theorie = null, voisine = null, qui = 'ordi', mots = false }) {
  const nomme = qui !== 'adversaire' && qui !== 'ordi' && typeof qui === 'string' && qui ? qui : null;
  const ADV = nomme || (qui === 'adversaire' ? L('Ton adversaire', 'Your opponent') : L('L’ordinateur', 'The computer'));
  const DE_ADV = nomme ? L(`de ${nomme}`, `from ${nomme}`) : qui === 'adversaire' ? L('de ton adversaire', 'from your opponent') : L('de l’ordinateur', 'from the computer');
  const m = jouerUci(fenAvant, uci);
  if (!m) return null;
  const best = jouerUci(fenAvant, meilleur);
  const v = verdictCoup({ avant, apres, joueur: m.color, joue: m.san, meilleur: best?.san || null, lang: langue() === 'en' ? 'en' : 'fr', etat, toi: ADV });
  if (!v) return null;
  const san = sanFr(m.san);
  // Partie déjà jouée (avantage énorme d'un côté) : perdre une pièce y change peu le score, mais ce n'est pas un
  // « bon coup » (audit 24 déc.). Si la meilleure réponse prend une pièce sans reprise possible, on le dit.
  if (v.id === 'bon' && reponse) {
    const apres1 = new Chess(fenAvant);
    apres1.move(m.san);
    const r1 = jouerUci(apres1.fen(), reponse);
    const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9 };
    const echange = m.captured && VAL[m.captured] >= VAL[r1?.captured];
    const meilleurCoup = !best || best.san === m.san;
    if (r1?.captured && 'nbrq'.includes(r1.captured) && !echange && !meilleurCoup) {
      const c2 = new Chess(apres1.fen());
      c2.move(r1.san);
      if (!c2.attackers(r1.to, m.color).length) {
        return {
          id: 'erreur', label: L('Pièce donnée ✘', 'Piece given away ✘'), mark: '?', san,
          pourquoi: L(`${ADV} pouvait répondre ${mots ? avecMots(r1.san) : sanFr(r1.san)} et prendre ${ART()[r1.captured]} en ${r1.to} sans que tu puisses reprendre. La partie était déjà décidée, mais garde tes pièces.`,
            `${ADV} could answer ${sanFr(r1.san)} and take ${ART()[r1.captured]} on ${r1.to}, and you cannot take back. The game was already decided, but keep your pieces.`),
          mieux: best && best.san !== m.san ? (mots ? avecMots(best.san) : sanFr(best.san)) : null,
          sanMots: avecMots(m.san), mieuxMots: best ? avecMots(best.san) : null,
        };
      }
    }
  }
  if (v.id === 'bon') {
    const r = raisonsDuCoup(fenAvant, m).map(sansBalises).filter((x) => !x.startsWith('('));
    const estMeilleur = !best || best.san === m.san;
    return {
      id: estMeilleur ? 'meilleur' : 'bon',
      label: estMeilleur ? L('Meilleur coup ★', 'Best move ★') : L('Bon coup ✔', 'Good move ✔'),
      mark: '', san, sanMots: avecMots(m.san),
      pourquoi: r.length ? L(`Ton coup ${r[0]}.`, `Your move ${r[0]}.`) : '',
      mieux: null,
    };
  }
  // Dame sortie très tôt (2.Dh5, 2.Df3…) : connue de la base ECO, mais les mondes apprennent à la garder à la maison
  // (audit 24 déc.) ; seule la pratique des très forts joueurs (Élite) l'excuse encore.
  const dameTot = m.piece === 'q' && Number(fenAvant.split(' ')[5] || 1) <= 5 && theorie?.source !== 'elite';
  if (theorie && !dameTot && ['imprecision', 'erreur'].includes(v.id)) {
    const nom = theorie.nom ? nomFr(theorie.nom) : '';
    const src = theorie.source === 'elite'
      ? L(`joué ${theorie.parties} fois par des joueurs de très haut niveau depuis cette position`, `played ${theorie.parties} times by top-level players from this position`)
      : nom ? L(`il figure dans la théorie (${nom})`, `it is part of opening theory (${nom})`) : L('il figure dans les lignes d’ouverture de l’appli', 'it is part of the app’s opening lines');
    return {
      id: 'theorie', label: L('Coup de théorie', 'Book move'), mark: '', san,
      pourquoi: L(`Coup connu : ${src}. Stockfish préfère ${best ? sanFr(best.san) : 'un autre coup'}, mais ton coup se joue.`, `A known move: ${src}. Stockfish prefers ${best ? sanFr(best.san) : 'another move'}, but your move is playable.`),
      mieux: null,
    };
  }
  // Coup faible : ce que l'adversaire peut faire maintenant (sa meilleure réponse selon Stockfish).
  const fenApres = new Chess(fenAvant);
  fenApres.move(m.san);
  const rep = jouerUci(fenApres.fen(), reponse);
  let pourquoi = '';
  if (rep) {
    // Ce que la réponse fait concrètement (faits chess.js sur la position après la réponse).
    const x = mots ? avecMots(rep.san) : sanFr(rep.san); // débutants : « Cd4 (le cavalier va en d4) »
    const apresRep = new Chess(fenApres.fen());
    apresRep.move(rep.san);
    const fenRep = apresRep.fen();
    const ou = (p) => `${ART()[p.type]} ${L('en', 'on')} ${p.square}`;
    const visees = cibles(fenRep, rep.to).filter((p) => p.type !== 'k');
    const enPrise = piecesEnDanger(fenRep, m.color);
    if (rep.san.endsWith('#')) pourquoi = L(`${ADV} pouvait faire échec et mat : ${x}.`, `${ADV} could checkmate: ${x}.`);
    else if (rep.captured) {
      const reprise = apresRep.attackers(rep.to, m.color).length > 0;
      const la = 'rq'.includes(rep.captured);
      pourquoi = reprise
        ? L(`${ADV} pouvait répondre ${x} et prendre ${ART()[rep.captured]} en ${rep.to}.`, `${ADV} could answer ${x} and take ${ART()[rep.captured]} on ${rep.to}.`)
        : L(`${ADV} pouvait répondre ${x} : il prend ${ART()[rep.captured]} en ${rep.to}, et aucune de tes pièces ne peut ${la ? 'la' : 'le'} reprendre tout de suite.`, `${ADV} could answer ${x}: it takes ${ART()[rep.captured]} on ${rep.to}, and none of your pieces can take back right away.`);
    } else if (rep.san.endsWith('+')) pourquoi = L(`${ADV} pouvait répondre ${x}, avec échec.`, `${ADV} could answer ${x}, with check.`);
    else if (visees.length) pourquoi = L(`${ADV} pouvait répondre ${x}, qui attaque ${ou(visees[0])}.`, `${ADV} could answer ${x}, attacking ${ou(visees[0])}.`);
    else if (enPrise.length) pourquoi = L(`Après sa réponse ${x}, ${ou(enPrise[0])} était ${'rq'.includes(enPrise[0].type) ? 'attaquée et mal protégée' : 'attaqué et mal protégé'}.`, `After its answer ${x}, ${ou(enPrise[0])} was attacked and poorly protected.`);
    else pourquoi = L(`La meilleure réponse ${DE_ADV} était ${x}.`, `The best answer ${DE_ADV} was ${x}.`);
  }
  pourquoi = [pourquoi, phraseVoisine(voisine, san), v.phrase].filter(Boolean).join(' ');
  const icone = { imprecision: '?!', erreur: '✘', gaffe: '✘✘' }[v.id];
  return { id: v.id, label: `${maj(v.label)} ${icone}`, mark: v.mark, san, pourquoi, mieux: best ? (mots ? avecMots(best.san) : sanFr(best.san)) : null,
    sanMots: avecMots(m.san), mieuxMots: best ? avecMots(best.san) : null };
}

// Bilan de la partie : nombre de coups par catégorie (meilleur, bon, théorie, imprécision, erreur, gaffe).
export function bilanCoups(notes) {
  const b = { meilleur: 0, bon: 0, theorie: 0, imprecision: 0, erreur: 0, gaffe: 0 };
  for (const n of notes || []) if (n && b[n.id] != null) b[n.id]++;
  return b;
}
