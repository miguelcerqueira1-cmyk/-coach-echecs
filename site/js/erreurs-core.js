// « Corrige tes erreurs » (18 déc., maquette validée https://claude.ai/artifact/8fgRmoXkvPJSDXoPHeAWiC) : logique pure.
// Les moments où tu pouvais mieux faire dans TES parties (analyse Stockfish de Mes parties, games-core.analyseGame)
// deviennent des exercices : tes erreurs et gaffes, les cadeaux de l'adversaire que tu n'as pas punis, les mats ratés.
// Rien n'est inventé : la position, ton coup et le coup préféré viennent tels quels de l'analyse.
// coach-echecs:erreurs-v1 { ex: [exercice…], faites: { id: { ok, d } }, parties: [gid…] }
// exercice : { id, gid, i, type: 'erreur'|'cadeau'|'mat', fen (à jouer), fenAvant (avant le coup adverse), dernier (uci
//   du coup adverse), best (uci), bestSan, joue (san joué dans la partie), cp (éval. avant, côté Blancs), couleur,
//   ctx: { adv, speed, date, url, coup } }
import { Chess } from '../vendor/chess.js';

export const KEY = 'coach-echecs:erreurs-v1';
export const EX_MAX = 200;
export const PARTIES_ANALYSE = 10; // « Analyser mes 10 dernières parties »
export const TOLERANCE = 50; // un autre coup est accepté s'il garde l'évaluation à 0,5 pion près (Stockfish)
const GRAVE = new Set(['erreur', 'gaffe']);

export function lire(storage = globalThis.localStorage) {
  try {
    const v = JSON.parse(storage.getItem(KEY) || 'null');
    if (v && typeof v === 'object') return { ex: Array.isArray(v.ex) ? v.ex : [], faites: v.faites && typeof v.faites === 'object' ? v.faites : {}, parties: Array.isArray(v.parties) ? v.parties : [] };
  } catch { /* illisible */ }
  return { ex: [], faites: {}, parties: [] };
}
export function ecrire(d, storage = globalThis.localStorage) {
  try { storage.setItem(KEY, JSON.stringify(d)); } catch { /* stockage plein */ }
}

const pourMoi = (mate, couleur) => mate != null && (couleur === 'w' ? mate > 0 : mate < 0);
const numero = (i) => `${Math.floor(i / 2) + 1}${i % 2 === 0 ? '.' : '…'}`;

// Exercices d'une partie analysée (plies = analyseGame(game, evals)). Un seul exercice par coup ; priorité
// mat raté > cadeau manqué > erreur. Jamais au 1er coup (il faut le coup adverse juste avant).
export function extraire(game, plies) {
  if (!game?.id || !Array.isArray(plies)) return [];
  const moi = game.color;
  const types = new Map();
  for (const p of plies) {
    if (p.mover !== moi || !p.bestUci || !p.fenBefore || p.i < 1) continue;
    if (pourMoi(p.mateBefore, moi) && !pourMoi(p.mateAfter, moi) && !/#$/.test(p.san || '')) types.set(p.i, 'mat');
    else if (p.cls && GRAVE.has(p.cls.id)) types.set(p.i, 'erreur');
  }
  // Cadeau manqué : l'adversaire fait une erreur ou une gaffe, et mon coup suivant en perd l'essentiel (comme resumePartie).
  for (const p of plies) {
    if (p.mover === moi || !p.cls || !GRAVE.has(p.cls.id)) continue;
    const n = plies[p.i + 1];
    if (n && n.mover === moi && n.loss >= 150 && n.bestUci && types.get(n.i) !== 'mat') types.set(n.i, 'cadeau');
  }
  const adv = moi === 'w' ? game.black : game.white;
  const out = [];
  for (const [i, type] of [...types].sort((a, b) => a[0] - b[0])) {
    const p = plies[i];
    const avant = plies[i - 1];
    if (!avant?.fenBefore || !avant.uci) continue;
    out.push({
      id: `${game.id}:${i}`, gid: game.id, i, type, fen: p.fenBefore, fenAvant: avant.fenBefore, dernier: avant.uci,
      best: p.bestUci, bestSan: p.bestSan, joue: p.san, cp: p.cpBefore ?? null, couleur: moi,
      ctx: { adv: adv || '', speed: game.speed || '', date: game.date || '', url: game.url ? `${game.url}#${i + 1}` : '', coup: numero(i) },
    });
  }
  return out;
}

// Ajoute les exercices d'une partie (sans doublon ; une partie n'est extraite qu'une fois ; les plus récents gardés).
export function noterPartie(d, game, plies) {
  if (!game?.id || d.parties.includes(game.id)) return d;
  const neufs = extraire(game, plies).filter((e) => !d.ex.some((x) => x.id === e.id) && !d.faites[e.id]);
  const ex = [...d.ex, ...neufs].sort((a, b) => String(b.ctx.date).localeCompare(String(a.ctx.date)) || a.i - b.i).slice(0, EX_MAX);
  return { ...d, ex, parties: [...d.parties, game.id].slice(-500) };
}

// Exercices à faire (pas encore faits), les parties les plus récentes d'abord.
export const aFaire = (d) => d.ex.filter((e) => !d.faites[e.id]);

export function compte(d) {
  const l = aFaire(d);
  return { total: l.length, erreur: l.filter((e) => e.type === 'erreur').length, cadeau: l.filter((e) => e.type === 'cadeau').length, mat: l.filter((e) => e.type === 'mat').length };
}

// Exercice terminé (réussi ou non) : il sort de la liste ; raté → il part dans « Ta revanche » (voir entreeRevanche).
export function marquer(d, id, ok, now = Date.now()) {
  return { ...d, faites: { ...d.faites, [id]: { ok: !!ok, d: now } } };
}

// Entrée de banque pour « Ta revanche » : [id, fen avant le coup adverse, 'coupAdverse solution', difficulté].
export const entreeRevanche = (e, rating = 0) => [`e:${e.id}`, e.fenAvant, `${e.dernier} ${e.best}`, Number(rating) || 0];

// Score UCI (camp au trait) → centipions du point de vue de `couleur` (mats bornés à ±1000).
export function cpPour(score, trait, couleur) {
  if (!score) return null;
  let v = score.type === 'mate' ? (score.value > 0 ? 1000 : -1000) : Math.max(-1000, Math.min(1000, score.value));
  if (score.type === 'mate' && score.value === 0) v = -1000;
  return trait === couleur ? v : -v;
}

// Verdict d'un coup proposé. scoreApres : score UCI de la position APRÈS le coup proposé (adversaire au trait),
// calculé par Stockfish (null s'il n'a pas pu calculer). Retour : 'meilleur' | 'aussi' | 'partie' | 'non'.
export function verdict(e, uci, scoreApres = null) {
  if (uci === e.best) return 'meilleur';
  const c = new Chess(e.fen);
  let m;
  try { m = c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] || 'q' }); } catch { return 'non'; }
  if (!m) return 'non';
  if (m.san === e.joue) return 'partie';
  if (c.isCheckmate()) return 'aussi';
  if (!scoreApres) return 'non';
  const trait = c.turn();
  if (e.type === 'mat') return scoreApres.type === 'mate' && cpPour(scoreApres, trait, e.couleur) > 0 ? 'aussi' : 'non';
  const avant = e.cp == null ? null : (e.couleur === 'w' ? e.cp : -e.cp);
  const apres = cpPour(scoreApres, trait, e.couleur);
  if (avant == null || apres == null) return 'non';
  return apres >= avant - TOLERANCE ? 'aussi' : 'non';
}

// Les PARTIES_ANALYSE dernières parties (hors partie locale) et celles qui restent à analyser.
export function aAnalyser(games, cache) {
  const dernieres = (games || []).filter((g) => !g.local && Array.isArray(g.san) && g.san.length > 1).slice(0, PARTIES_ANALYSE);
  return { dernieres, restantes: dernieres.filter((g) => !(cache?.[g.id]?.evals?.length === g.san.length + 1)) };
}
