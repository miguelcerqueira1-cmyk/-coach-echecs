// « Mes points faibles » : ce qui revient dans MES parties analysées par Stockfish (logique pure).
// resumePartie : petit résumé par partie, gardé avec l'analyse (coach-echecs:analyses-v1, champ resume) ;
// pointsFaibles : les points qui reviennent le plus, triés par nombre de parties touchées.
// Tous les comptes viennent des calculs de Stockfish (classement des coups) et de chess.js (pièces en
// prise) ; rien n'est estimé.

import { langue, pl } from './i18n.js';

const L = (fr, en) => (langue() === 'en' ? en : fr);
const GRAVE = new Set(['erreur', 'gaffe']);

// plies : analyseGame(game, evals) ; deviation : repertoireDeviation (facultatif).
export function resumePartie(game, plies, deviation = null) {
  const moi = plies.filter((p) => p.mover === game.color && p.cls);
  const graves = moi.filter((p) => GRAVE.has(p.cls.id));
  // Cadeau manqué : l'adversaire fait une erreur ou une gaffe, et mon coup suivant en perd l'essentiel.
  let occasions = 0;
  for (const p of plies) {
    if (p.mover === game.color || !p.cls || !GRAVE.has(p.cls.id)) continue;
    const n = plies[p.i + 1];
    if (n && n.mover === game.color && n.loss >= 150) occasions++;
  }
  // Mat raté : Stockfish voyait un mat forcé pour moi avant mon coup, et plus après (ni mat donné).
  const pourMoi = (m) => m != null && (game.color === 'w' ? m > 0 : m < 0);
  const matsRates = plies.filter((p) => p.mover === game.color && pourMoi(p.mateBefore) && p.bestSan && !pourMoi(p.mateAfter) && !/#$/.test(p.san || '')).length;
  const phase = (ph) => graves.filter((p) => p.phase === ph).length;
  return {
    v: 1,
    pieces: graves.filter((p) => p.hanging?.length).length,
    occasions,
    matsRates,
    ouverture: phase('ouverture'),
    milieu: phase('milieu de partie'),
    finale: phase('finale'),
    horsRepertoire: deviation?.who === 'moi' ? 1 : 0,
    temps: game.finTemps === 'moi' ? 1 : 0,
    graves: graves.length,
  };
}

// Points suivis : champ du résumé, besoin de la routine (routine-core.js BESOINS), textes.
export const POINTS = [
  { id: 'pieces', besoin: 'pieces', titre: () => L('Pièces laissées en prise', 'Pieces left hanging'),
    phrase: (n, t) => L(`Dans ${n} ${pl(n, 'partie', 'parties')} sur ${t}, tu as laissé une pièce se faire prendre.`, `In ${n} of ${t} ${pl(t, 'game', 'games')}, you left a piece to be taken.`),
    conseil: () => L('Avant chaque coup : quelles pièces sont attaquées ? Sont-elles protégées ?', 'Before every move: which pieces are attacked? Are they protected?') },
  { id: 'matsRates', besoin: 'finales', titre: () => L('Mats ratés', 'Missed mates'),
    phrase: (n, t) => L(`Dans ${n} ${pl(n, 'partie', 'parties')} sur ${t}, tu avais un mat forcé et tu ne l’as pas joué.`, `In ${n} of ${t} ${pl(t, 'game', 'games')}, you had a forced mate and did not play it.`),
    conseil: () => L('Quand l’adversaire a peu de cases pour son roi, cherche d’abord les échecs.', 'When the enemy king has few squares, look at checks first.') },
  { id: 'occasions', besoin: 'pieces', titre: () => L('Cadeaux pas saisis', 'Gifts not taken'),
    phrase: (n, t) => L(`Dans ${n} ${pl(n, 'partie', 'parties')} sur ${t}, ton adversaire a fait une grosse faute et tu n’en as pas profité.`, `In ${n} of ${t} ${pl(t, 'game', 'games')}, your opponent made a big mistake and you did not take advantage.`),
    conseil: () => L('Après chaque coup adverse : qu’est-ce qu’il ne protège plus ?', 'After every opponent move: what does it no longer protect?') },
  { id: 'ouverture', besoin: 'pieges', titre: () => L('Fautes dans l’ouverture', 'Mistakes in the opening'),
    phrase: (n, t) => L(`Dans ${n} ${pl(n, 'partie', 'parties')} sur ${t}, une erreur dès les 10 premiers coups.`, `In ${n} of ${t} ${pl(t, 'game', 'games')}, a mistake within the first 10 moves.`),
    conseil: () => L('Revois les pièges de tes ouvertures : ce sont souvent les mêmes.', 'Review the traps in your openings: they are often the same ones.') },
  { id: 'horsRepertoire', besoin: 'pieges', titre: () => L('Sortie de ton répertoire', 'Leaving your repertoire'),
    phrase: (n, t) => L(`Dans ${n} ${pl(n, 'partie', 'parties')} sur ${t}, tu as quitté ton répertoire avant ton adversaire.`, `In ${n} of ${t} ${pl(t, 'game', 'games')}, you left your repertoire before your opponent.`),
    conseil: () => L('Répète tes lignes en révision : quelques minutes par jour suffisent.', 'Drill your lines in review: a few minutes a day is enough.') },
  { id: 'finale', besoin: 'finales', titre: () => L('Fautes en finale', 'Mistakes in the endgame'),
    phrase: (n, t) => L(`Dans ${n} ${pl(n, 'partie', 'parties')} sur ${t}, une erreur dans la finale.`, `In ${n} of ${t} ${pl(t, 'game', 'games')}, a mistake in the endgame.`),
    conseil: () => L('Les finales essentielles s’apprennent une fois pour toutes.', 'The essential endgames are learned once and for all.') },
  { id: 'temps', besoin: 'temps', titre: () => L('Défaites au temps', 'Losses on time'),
    phrase: (n, t) => L(`${n} ${pl(n, 'partie perdue', 'parties perdues')} au temps sur ${t}.`, `${n} of ${t} ${pl(t, 'game', 'games')} lost on time.`),
    conseil: () => L('Joue vite les coups simples, garde ton temps pour les moments qui comptent.', 'Play simple moves quickly, keep your time for the moments that matter.') },
];

// resumes : liste de résumés (une partie chacun). Retour : points touchés au moins une fois, du plus
// fréquent au moins fréquent ; { id, besoin, n (parties touchées), total, titre, phrase, conseil }.
export function pointsFaibles(resumes) {
  const r = (resumes || []).filter(Boolean);
  const total = r.length;
  if (!total) return [];
  return POINTS.map((p, ordre) => ({ p, ordre, n: r.filter((x) => (x[p.id] || 0) > 0).length }))
    .filter((x) => x.n > 0)
    .sort((a, b) => b.n - a.n || a.ordre - b.ordre)
    .map(({ p, n }) => ({ id: p.id, besoin: p.besoin, n, total, titre: p.titre(), phrase: p.phrase(n, total), conseil: p.conseil() }));
}

// Besoins de la routine (sans doublon) des points les plus fréquents (2 au plus).
export function besoinsDe(points, max = 2) {
  return [...new Set(points.map((p) => p.besoin))].slice(0, max);
}
